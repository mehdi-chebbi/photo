import React, { useState, useEffect } from 'react';
import { API_BASE } from '../constants';
import { 
  MessageSquare, Filter, CheckCircle, Clock, AlertCircle, Search, User, Mail, Calendar, 
  Bug, Lightbulb, TrendingUp, MessageCircle, RefreshCw, Download
} from 'lucide-react';

const AdminFeedbackPage = ({ token, showSuccess, showError }) => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    user_id: ''
  });
  const [stats, setStats] = useState(null);

  const categories = [
    { value: 'general', label: 'Général', icon: MessageCircle, color: 'blue' },
    { value: 'bug', label: 'Bug', icon: Bug, color: 'red' },
    { value: 'feature', label: 'Fonctionnalité', icon: Lightbulb, color: 'yellow' },
    { value: 'improvement', label: 'Amélioration', icon: TrendingUp, color: 'green' }
  ];

  const statuses = [
    { value: 'pending', label: 'En attente', icon: Clock, color: 'yellow' },
    { value: 'reviewed', label: 'Examiné', icon: AlertCircle, color: 'blue' },
    { value: 'resolved', label: 'Résolu', icon: CheckCircle, color: 'green' }
  ];

  useEffect(() => {
    fetchFeedbacks();
    fetchStats();
  }, []);

  useEffect(() => {
    fetchFeedbacks();
  }, [filters]);

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const res = await fetch(`${API_BASE}/api/feedbacks?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (res.ok) {
        setFeedbacks(data.feedbacks || []);
      } else {
        showError('Erreur lors du chargement des feedbacks');
      }
    } catch {
      showError('Erreur lors du chargement des feedbacks');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/feedbacks/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await res.json();
      if (res.ok) {
        setStats(data);
      }
    } catch {
      console.error('Failed to fetch feedback stats');
    }
  };

  const updateFeedbackStatus = async (feedbackId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/feedbacks/${feedbackId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await res.json();
      if (res.ok) {
        showSuccess('Statut mis à jour avec succès');
        fetchFeedbacks();
        fetchStats();
      } else {
        showError(data.error || 'Erreur lors de la mise à jour du statut');
      }
    } catch {
      showError('Erreur lors de la mise à jour du statut');
    }
  };

  const getCategoryIcon = (categoryValue) => {
    const categoryObj = categories.find(cat => cat.value === categoryValue);
    const Icon = categoryObj ? categoryObj.icon : MessageCircle;
    return <Icon className={`w-4 h-4 text-${categoryObj?.color || 'gray'}-500`} />;
  };

  const getStatusIcon = (statusValue) => {
    const statusObj = statuses.find(stat => stat.value === statusValue);
    const Icon = statusObj ? statusObj.icon : Clock;
    return <Icon className={`w-4 h-4 text-${statusObj?.color || 'gray'}-500`} />;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const exportFeedbacks = () => {
    const csvContent = [
      ['Utilisateur', 'Email', 'Feedback', 'Catégorie', 'Statut', 'Date'],
      ...feedbacks.flatMap(userGroup => 
        userGroup.feedbacks.map(feedback => [
          userGroup.user_name,
          userGroup.user_email,
          `"${feedback.feedback_text.replace(/"/g, '""')}"`,
          feedback.category,
          feedback.status,
          formatDate(feedback.created_at)
        ])
      )
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `feedbacks_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Feedbacks</h1>
            <p className="text-gray-600">Gérez les feedbacks et suggestions des utilisateurs</p>
          </div>
          <button
            onClick={exportFeedbacks}
            className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition"
          >
            <Download className="w-4 h-4" />
            <span>Exporter</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Feedbacks</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_feedbacks}</p>
              </div>
              <MessageSquare className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          {stats.category_stats?.map((stat) => {
            const category = categories.find(cat => cat.value === stat.category);
            const Icon = category ? category.icon : MessageCircle;
            return (
              <div key={stat.category} className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{category?.label || stat.category}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.count}</p>
                  </div>
                  <Icon className={`w-8 h-8 text-${category?.color || 'gray'}-500`} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
          <Filter className="w-5 h-5 mr-2 text-blue-500" />
          Filtres
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Catégorie</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Toutes les catégories</option>
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Tous les statuts</option>
              {statuses.map(status => (
                <option key={status.value} value={status.value}>{status.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Utilisateur</label>
            <select
              value={filters.user_id}
              onChange={(e) => setFilters(prev => ({ ...prev, user_id: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Tous les utilisateurs</option>
              {stats?.user_stats?.map(user => (
                <option key={user.email} value={user.email}>
                  {user.name} ({user.feedback_count})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button
            onClick={() => setFilters({ category: '', status: '', user_id: '' })}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Réinitialiser les filtres</span>
          </button>
        </div>
      </div>

      {/* Feedbacks List */}
      <div className="bg-white rounded-xl shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center">
            <MessageSquare className="w-5 h-5 mr-2 text-blue-500" />
            Feedbacks ({feedbacks.reduce((total, group) => total + group.feedbacks.length, 0)})
          </h3>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Chargement des feedbacks...</p>
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Aucun feedback trouvé</p>
            </div>
          ) : (
            <div className="space-y-6">
              {feedbacks.map((userGroup) => (
                <div key={userGroup.user_email} className="border border-gray-200 rounded-lg p-6">
                  {/* User Header */}
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">{userGroup.user_name}</h4>
                        <p className="text-sm text-gray-600 flex items-center">
                          <Mail className="w-3 h-3 mr-1" />
                          {userGroup.user_email}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {userGroup.feedbacks.length} feedback(s)
                    </div>
                  </div>

                  {/* Feedbacks List */}
                  <div className="space-y-4">
                    {userGroup.feedbacks.map((feedback) => (
                      <div key={feedback.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            {getCategoryIcon(feedback.category)}
                            <span className="text-sm font-medium text-gray-700 capitalize">
                              {categories.find(cat => cat.value === feedback.category)?.label || feedback.category}
                            </span>
                            <span className="text-gray-400">•</span>
                            {getStatusIcon(feedback.status)}
                            <span className="text-sm font-medium text-gray-700 capitalize">
                              {statuses.find(stat => stat.value === feedback.status)?.label || feedback.status}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <select
                              value={feedback.status}
                              onChange={(e) => updateFeedbackStatus(feedback.id, e.target.value)}
                              className="text-sm px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {statuses.map(status => (
                                <option key={status.value} value={status.value}>
                                  {status.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="text-gray-800 mb-3 leading-relaxed">
                          {feedback.feedback_text}
                        </p>

                        <div className="flex items-center justify-between text-sm text-gray-500">
                          <div className="flex items-center space-x-4">
                            <span className="flex items-center">
                              <Calendar className="w-3 h-3 mr-1" />
                              {formatDate(feedback.created_at)}
                            </span>
                            {feedback.updated_at !== feedback.created_at && (
                              <span className="text-xs">
                                Mis à jour: {formatDate(feedback.updated_at)}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-gray-400">
                            ID: {feedback.id}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminFeedbackPage;
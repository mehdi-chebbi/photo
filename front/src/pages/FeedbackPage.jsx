import React, { useState } from 'react';
import { API_BASE } from '../constants';
import { 
  MessageSquare, Send, CheckCircle, AlertCircle, Star, Bug, Lightbulb, TrendingUp
} from 'lucide-react';

const FeedbackPage = ({ token, user, showSuccess, showError }) => {
  const [feedback, setFeedback] = useState('');
  const [category, setCategory] = useState('general');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const categories = [
    { value: 'general', label: 'Général', icon: MessageSquare, color: 'blue', 
      selectedClass: 'border-blue-500 bg-blue-50', iconClass: 'text-blue-500' },
    { value: 'bug', label: 'Bug', icon: Bug, color: 'red', 
      selectedClass: 'border-red-500 bg-red-50', iconClass: 'text-red-500' },
    { value: 'feature', label: 'Fonctionnalité', icon: Lightbulb, color: 'yellow', 
      selectedClass: 'border-yellow-500 bg-yellow-50', iconClass: 'text-yellow-500' },
    { value: 'improvement', label: 'Amélioration', icon: TrendingUp, color: 'green', 
      selectedClass: 'border-green-500 bg-green-50', iconClass: 'text-green-500' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!feedback.trim()) {
      showError('Veuillez entrer votre feedback');
      return;
    }

    setSubmitting(true);
    
    try {
      const res = await fetch(`${API_BASE}/api/feedbacks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          feedback_text: feedback.trim(),
          category
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l\'envoi du feedback');
      }

      showSuccess('Feedback envoyé avec succès !');
      setSubmitted(true);
      setFeedback('');
      setCategory('general');
      
      // Reset submitted state after 3 seconds
      setTimeout(() => setSubmitted(false), 3000);
      
    } catch (error) {
      showError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryIcon = (categoryValue) => {
    const categoryObj = categories.find(cat => cat.value === categoryValue);
    const Icon = categoryObj ? categoryObj.icon : MessageSquare;
    const colorClass = categoryObj ? categoryObj.iconClass : 'text-gray-500';
    return <Icon className={`w-5 h-5 ${colorClass}`} />;
  };

  const getCategoryColor = (categoryValue) => {
    const categoryObj = categories.find(cat => cat.value === categoryValue);
    return categoryObj ? categoryObj.color : 'gray';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Feedback</h1>
        <p className="text-gray-600">Partagez vos suggestions et améliorations pour l'application</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Feedback Form */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-lg p-8">
            {submitted ? (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Merci pour votre feedback !</h3>
                <p className="text-gray-600">Votre contribution nous aide à améliorer l'application.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Catégorie du feedback
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {categories.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setCategory(cat.value)}
                        className={`flex items-center space-x-2 p-3 rounded-lg border-2 transition-all ${
                          category === cat.value
                            ? cat.selectedClass
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <cat.icon className={`w-5 h-5 ${cat.iconClass}`} />
                        <span className="font-medium text-gray-700">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="feedback" className="block text-sm font-medium text-gray-700 mb-2">
                    Votre feedback *
                  </label>
                  <textarea
                    id="feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={8}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                    placeholder="Décrivez votre suggestion, bug ou idée d'amélioration..."
                    disabled={submitting}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    {feedback.length}/1000 caractères
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
                    <AlertCircle className="w-4 h-4" />
                    <span>Votre feedback sera anonyme et uniquement visible par les administrateurs</span>
                  </div>
                  
                  <button
                    type="submit"
                    disabled={submitting || !feedback.trim()}
                    className="flex items-center space-x-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Envoi en cours...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>Envoyer le feedback</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Info Card */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <MessageSquare className="w-5 h-5 mr-2 text-blue-500" />
              Comment ça marche ?
            </h3>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600">1</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Choisissez une catégorie</p>
                  <p className="text-sm text-gray-600">Sélectionnez le type de feedback que vous souhaitez envoyer</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600">2</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Décrivez votre feedback</p>
                  <p className="text-sm text-gray-600">Soyez aussi précis que possible pour nous aider à comprendre</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-blue-600">3</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Envoyez et suivez</p>
                  <p className="text-sm text-gray-600">Les administrateurs examineront votre feedback</p>
                </div>
              </div>
            </div>
          </div>

          {/* Categories Info */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Star className="w-5 h-5 mr-2 text-yellow-500" />
              Types de feedback
            </h3>
            <div className="space-y-3">
              {categories.map((cat) => (
                <div key={cat.value} className="flex items-center space-x-3">
                  <cat.icon className={`w-5 h-5 ${cat.iconClass}`} />
                  <div>
                    <p className="text-sm font-medium text-gray-800">{cat.label}</p>
                    <p className="text-xs text-gray-500">
                      {cat.value === 'general' && 'Commentaires généraux sur l\'application'}
                      {cat.value === 'bug' && 'Problèmes techniques et erreurs'}
                      {cat.value === 'feature' && 'Nouvelles fonctionnalités souhaitées'}
                      {cat.value === 'improvement' && 'Suggestions d\'amélioration'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackPage;
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { API_BASE } from '../constants';
import { 
  Search, ImageIcon, Download, Square, ChevronLeft, ChevronRight, Camera, MapPin, Calendar, ExternalLink
} from 'lucide-react';
import Swal from 'sweetalert2';

const SharedGallery = () => {
  const { shareId } = useParams();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImages, setSelectedImages] = useState([]);
  const [downloading, setDownloading] = useState(false);
  const [shareInfo, setShareInfo] = useState(null);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const imagesPerPage = 12;

  // Helper function to get the appropriate date (date_taken if available, otherwise created_at)
  const getImageDate = (image) => {
    if (image.date_taken) {
      return new Date(image.date_taken);
    }
    return new Date(image.created_at);
  };
  
  // Format date for display
  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  // Get formatted taken date if available
  const getTakenDate = (image) => {
    if (image.date_taken) {
      return formatDate(new Date(image.date_taken));
    }
    return null;
  };
  
  // Get formatted upload date
  const getUploadDate = (image) => {
    return formatDate(new Date(image.created_at));
  };

  useEffect(() => {
    fetchSharedImages();
  }, [shareId]);

  const fetchSharedImages = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/share/${shareId}`);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Lien de partage invalide ou expiré');
      }
      
      setShareInfo(data.shareInfo);
      setImages(data.images);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (imageId, originalName) => {
    // Show confirmation dialog
    const result = await Swal.fire({
      title: 'Confirmer le téléchargement',
      text: `Voulez-vous télécharger "${originalName}" ?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non'
    });

    if (!result.isConfirmed) {
      return; // User cancelled
    }

    try {
      const res = await fetch(`${API_BASE}/api/share/${shareId}/download/${imageId}`);
      if (!res.ok) throw new Error('Erreur lors du téléchargement');
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      a.click();
      window.URL.revokeObjectURL(url);
      
      Swal.fire({
        title: 'Succès!',
        text: 'Image téléchargée avec succès',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (err) {
      Swal.fire({
        title: 'Erreur!',
        text: err.message,
        icon: 'error'
      });
    }
  };

  const handleBulkDownload = async () => {
    if (selectedImages.length === 0) return;
    
    // Show confirmation dialog
    const result = await Swal.fire({
      title: 'Confirmer le téléchargement',
      text: `Voulez-vous télécharger ${selectedImages.length} image(s) ?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non'
    });

    if (!result.isConfirmed) {
      return; // User cancelled
    }
    
    setDownloading(true);
    
    try {
      // Show SweetAlert2 with spinner
      Swal.fire({
        title: 'Téléchargement en cours',
        html: 'Veuillez patienter pendant que nous préparons votre fichier...',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
      
      const folderName = `photo_telechargé_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
      
      // Use fetch with progress tracking
      const response = await fetch(`${API_BASE}/api/share/${shareId}/bulk-download`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageIds: selectedImages
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        Swal.close();
        throw new Error(errorData.error || 'Erreur lors du téléchargement des images');
      }
      
      // Get the content disposition header to extract the filename
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition && contentDisposition.match(/filename="(.+)"/);
      const filename = filenameMatch ? filenameMatch[1] : `${folderName}.zip`;
      
      // Get the reader from the response body
      const reader = response.body.getReader();
      let chunks = [];
      
      // Read the data in chunks
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        chunks.push(value);
      }
      
      // Create a blob from all the chunks
      const blob = new Blob(chunks, { type: 'application/zip' });
      
      // Create a download link
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Close the SweetAlert2 dialog
      Swal.close();
      
      Swal.fire({
        title: 'Succès!',
        text: `${selectedImages.length} image(s) téléchargée(s) avec succès`,
        icon: 'success',
        timer: 3000,
        showConfirmButton: false
      });
      
      setSelectedImages([]);
    } catch (err) {
      console.error('Download error:', err);
      // Close the SweetAlert2 dialog
      Swal.close();
      Swal.fire({
        title: 'Erreur!',
        text: err.message || 'Erreur lors de la création du fichier zip',
        icon: 'error'
      });
    } finally {
      setDownloading(false);
    }
  };

  const toggleImageSelection = (imageId) => {
    setSelectedImages(prev => {
      if (prev.includes(imageId)) {
        return prev.filter(id => id !== imageId);
      } else {
        return [...prev, imageId];
      }
    });
  };

  const selectAllImages = () => {
    if (selectedImages.length === images.length) {
      setSelectedImages([]);
    } else {
      setSelectedImages(images.map(img => img.id));
    }
  };

  // Pagination
  const indexOfLastImage = currentPage * imagesPerPage;
  const indexOfFirstImage = indexOfLastImage - imagesPerPage;
  const currentImages = images.slice(indexOfFirstImage, indexOfLastImage);
  const totalPages = Math.ceil(images.length / imagesPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-yellow-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Chargement des images...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-yellow-50">
        <div className="text-center bg-white p-8 rounded-xl shadow-lg max-w-md">
          <div className="text-red-500 text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Lien invalide</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <a 
            href="/" 
            className="inline-flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition"
          >
            <ExternalLink className="w-5 h-5" />
            <span>Aller à l'accueil</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-yellow-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Galerie Partagée</h1>
              {shareInfo && (
                <p className="text-gray-600">
                  {images.length} image(s) partagée(s) • 
                  Créé le {new Date(shareInfo.created_at).toLocaleDateString('fr-FR')}
                </p>
              )}
            </div>
            <a 
              href="/" 
              className="inline-flex items-center space-x-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Retour</span>
            </a>
          </div>
        </div>
      </div>

      {/* Selection Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={selectAllImages}
                className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Square className={`w-5 h-5 ${selectedImages.length === images.length && images.length > 0 ? 'fill-current text-blue-500' : ''}`} />
                <span>{selectedImages.length === images.length && images.length > 0 ? 'Désélectionner tout' : 'Sélectionner tout'}</span>
              </button>
              <span className="text-sm text-gray-600">
                {selectedImages.length > 0 ? `${selectedImages.length} image(s) sélectionnée(s)` : 'Aucune image sélectionnée'}
              </span>
              
              {selectedImages.length > 0 && (
                <button
                  onClick={handleBulkDownload}
                  disabled={downloading}
                  className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition disabled:opacity-50"
                >
                  <Download className="w-5 h-5" />
                  <span>{downloading ? 'Téléchargement...' : `Télécharger ${selectedImages.length} image(s)`}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Images Grid */}
        {images.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <ImageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucune image</h3>
            <p className="text-gray-500">Cette galerie ne contient aucune image pour le moment.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
              {currentImages.map((image) => (
                <div key={image.id} className="relative group">
                  <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 shadow-md hover:shadow-xl transition-shadow duration-300">
                    <img
                      src={`${API_BASE}/api/share/${shareId}/image/${image.id}`}
                      alt={image.original_name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="w-full h-full flex items-center justify-center bg-gray-100" style={{display: 'none'}}>
                      <ImageIcon className="w-12 h-12 text-gray-400" />
                    </div>
                    
                    {/* Selection checkbox */}
                    <div className="absolute top-2 left-2">
                      <button
                        onClick={() => toggleImageSelection(image.id)}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          selectedImages.includes(image.id)
                            ? 'bg-blue-500 border-blue-500 text-white'
                            : 'bg-white/90 border-gray-300 text-gray-600 hover:border-blue-500'
                        }`}
                      >
                        {selectedImages.includes(image.id) && (
                          <svg className="w-4 h-4 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </button>
                    </div>

                    {/* Download button */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleDownload(image.id, image.original_name)}
                        className="w-8 h-8 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors shadow-lg"
                      >
                        <Download className="w-4 h-4 mx-auto" />
                      </button>
                    </div>

                    {/* Image info overlay */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-white text-sm font-medium truncate">{image.original_name}</p>
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center space-x-2 text-white/80 text-xs">
                          {getTakenDate(image) && (
                            <>
                              <Calendar className="w-3 h-3" />
                              <span>{getTakenDate(image)}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center space-x-2 text-white/80 text-xs">
                          {(image.camera_make || image.camera_model) && (
                            <>
                              <Camera className="w-3 h-3" />
                              <span>{image.camera_make || ''} {image.camera_model?.split(' ')[0] || ''}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() => paginate(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                
                {[...Array(totalPages)].map((_, index) => (
                  <button
                    key={index + 1}
                    onClick={() => paginate(index + 1)}
                    className={`px-3 py-2 rounded-lg transition ${
                      currentPage === index + 1
                        ? 'bg-blue-500 text-white'
                        : 'border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
                
                <button
                  onClick={() => paginate(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SharedGallery;
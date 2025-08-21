import { useState } from 'react';
import { Image, Music, FileText, Eye, Ear, Hand, Download, ExternalLink, Heart, Share2 } from 'lucide-react';

interface SearchResult {
  id: string;
  title: string;
  description?: string;
  type: 'image' | 'audio' | 'text' | 'multimodal';
  url?: string;
  thumbnail?: string;
  file_path?: string;
  tags?: string[];
  sensory_attributes?: {
    visual?: {
      brightness?: number;
      color_dominance?: string;
      complexity?: number;
    };
    auditory?: {
      volume?: number;
      pitch?: number;
      rhythm?: number;
    };
    tactile?: {
      texture?: number;
      temperature?: number;
      hardness?: number;
    };
  };
  relevance_score?: number;
  created_at?: string;
  user_id?: string;
}

interface SearchResultsProps {
  results: SearchResult[];
  isLoading?: boolean;
  query?: string;
  onResultClick?: (result: SearchResult) => void;
}

export default function SearchResults({ results, isLoading, query, onResultClick }: SearchResultsProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedType, setSelectedType] = useState<string>('all');

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <Image className="w-4 h-4" />;
      case 'audio':
        return <Music className="w-4 h-4" />;
      case 'text':
        return <FileText className="w-4 h-4" />;
      case 'multimodal':
        return (
          <div className="flex space-x-1">
            <Eye className="w-3 h-3" />
            <Ear className="w-3 h-3" />
            <Hand className="w-3 h-3" />
          </div>
        );
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'image':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'audio':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'text':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'multimodal':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const filteredResults = selectedType === 'all' 
    ? results 
    : results.filter(result => result.type === selectedType);

  const formatRelevanceScore = (score?: number) => {
    if (!score) return 'N/A';
    return `${(score * 100).toFixed(1)}%`;
  };

  const getSensoryInfo = (result: SearchResult) => {
    const sensory = result.sensory_attributes;
    if (!sensory) return null;

    const info = [];
    if (sensory.visual) {
      info.push(`👁️ Brillo: ${sensory.visual.brightness || 'N/A'}`);
    }
    if (sensory.auditory) {
      info.push(`👂 Volumen: ${sensory.auditory.volume || 'N/A'}`);
    }
    if (sensory.tactile) {
      info.push(`✋ Textura: ${sensory.tactile.texture || 'N/A'}`);
    }
    return info;
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Buscando contenido...</p>
        </div>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className="w-full max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🔍</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {query ? 'No se encontraron resultados' : 'Realiza una búsqueda'}
          </h3>
          <p className="text-gray-600">
            {query 
              ? 'Intenta con diferentes términos o modalidades de búsqueda'
              : 'Usa la búsqueda multimodal para encontrar contenido'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Results Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Resultados de Búsqueda
          </h2>
          <p className="text-gray-600">
            {filteredResults.length} resultado{filteredResults.length !== 1 ? 's' : ''} encontrado{filteredResults.length !== 1 ? 's' : ''}
            {query && ` para "${query}"`}
          </p>
        </div>

        {/* Filters and View Controls */}
        <div className="flex items-center space-x-4">
          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Todos los tipos</option>
            <option value="image">Imágenes 👁️</option>
            <option value="audio">Audio 👂</option>
            <option value="text">Texto</option>
            <option value="multimodal">Multimodal</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 text-sm ${
                viewMode === 'grid'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Cuadrícula
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-sm ${
                viewMode === 'list'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              Lista
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid/List */}
      <div className={`${
        viewMode === 'grid'
          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
          : 'space-y-4'
      }`}>
        {filteredResults.map((result) => (
          <div
            key={result.id}
            className={`bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer ${
              viewMode === 'list' ? 'flex' : ''
            }`}
            onClick={() => onResultClick?.(result)}
          >
            {/* Content Preview */}
            <div className={`${
              viewMode === 'list' ? 'w-48 flex-shrink-0' : 'aspect-video'
            } bg-gray-100 relative`}>
              {result.type === 'image' && result.thumbnail ? (
                <img
                  src={result.thumbnail}
                  alt={result.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <div className={`p-4 rounded-full ${getTypeColor(result.type)}`}>
                    {getTypeIcon(result.type)}
                  </div>
                </div>
              )}
              
              {/* Type Badge */}
              <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium border ${
                getTypeColor(result.type)
              }`}>
                <div className="flex items-center space-x-1">
                  {getTypeIcon(result.type)}
                  <span className="capitalize">{result.type}</span>
                </div>
              </div>

              {/* Relevance Score */}
              {result.relevance_score && (
                <div className="absolute top-2 right-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs">
                  {formatRelevanceScore(result.relevance_score)}
                </div>
              )}
            </div>

            {/* Content Info */}
            <div className="p-4 flex-1">
              <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                {result.title}
              </h3>
              
              {result.description && (
                <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                  {result.description}
                </p>
              )}

              {/* Tags */}
              {result.tags && result.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {result.tags.slice(0, 3).map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                  {result.tags.length > 3 && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                      +{result.tags.length - 3}
                    </span>
                  )}
                </div>
              )}

              {/* Sensory Information */}
              {getSensoryInfo(result) && (
                <div className="mb-3">
                  <div className="text-xs text-gray-500 space-y-1">
                    {getSensoryInfo(result)?.map((info, index) => (
                      <div key={index}>{info}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div className="flex items-center space-x-2">
                  <button className="text-gray-400 hover:text-red-500 transition-colors">
                    <Heart className="w-4 h-4" />
                  </button>
                  <button className="text-gray-400 hover:text-blue-500 transition-colors">
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex items-center space-x-2">
                  {result.url && (
                    <button className="text-gray-400 hover:text-green-500 transition-colors">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  )}
                  <button className="text-gray-400 hover:text-blue-500 transition-colors">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Load More Button (if needed) */}
      {filteredResults.length > 0 && (
        <div className="text-center mt-8">
          <button className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200 transition-colors">
            Cargar más resultados
          </button>
        </div>
      )}
    </div>
  );
}
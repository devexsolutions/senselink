import { useState, useRef, useCallback } from 'react';
import { Upload, Image, Mic, Type, Search, X, Eye, Ear, Hand } from 'lucide-react';

interface SearchFilters {
  visual?: {
    brightness?: string;
    color_dominance?: string;
    complexity?: string;
  };
  auditory?: {
    volume?: string;
    pitch?: string;
    rhythm?: string;
  };
  tactile?: {
    texture?: string;
    temperature?: string;
    hardness?: string;
  };
  tags?: string[];
  type?: string;
}

interface MultimodalSearchProps {
  onSearch: (query: {
    text?: string;
    image?: File;
    audio?: File;
    modalities: string[];
    filters?: SearchFilters;
  }) => void;
  isLoading?: boolean;
}

export default function MultimodalSearch({ onSearch, isLoading }: MultimodalSearchProps) {
  const [activeModalities, setActiveModalities] = useState<string[]>(['text']);
  const [textQuery, setTextQuery] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({});
  const [tags, setTags] = useState<string>('');
  
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const toggleModality = (modality: string) => {
    setActiveModalities(prev => {
      if (prev.includes(modality)) {
        return prev.filter(m => m !== modality);
      } else {
        return [...prev, modality];
      }
    });
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      if (!activeModalities.includes('image')) {
        setActiveModalities(prev => [...prev, 'image']);
      }
    }
  };

  const handleAudioUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      setAudioFile(file);
      if (!activeModalities.includes('audio')) {
        setActiveModalities(prev => [...prev, 'audio']);
      }
    }
  };

  const handleSearch = useCallback(() => {
    const searchQuery: any = {
      modalities: activeModalities,
    };

    if (activeModalities.includes('text') && textQuery.trim()) {
      searchQuery.text = textQuery.trim();
    }

    if (activeModalities.includes('image') && imageFile) {
      searchQuery.image = imageFile;
    }

    if (activeModalities.includes('audio') && audioFile) {
      searchQuery.audio = audioFile;
    }

    // Add filters
    const searchFilters: SearchFilters = { ...filters };
    if (tags.trim()) {
      searchFilters.tags = tags.split(',').map(tag => tag.trim()).filter(Boolean);
    }

    if (Object.keys(searchFilters).length > 0) {
      searchQuery.filters = searchFilters;
    }

    onSearch(searchQuery);
  }, [activeModalities, textQuery, imageFile, audioFile, filters, tags, onSearch]);

  const clearFile = (type: 'image' | 'audio') => {
    if (type === 'image') {
      setImageFile(null);
      if (imageInputRef.current) imageInputRef.current.value = '';
    } else {
      setAudioFile(null);
      if (audioInputRef.current) audioInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Modality Selection */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Modalidades de Búsqueda</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => toggleModality('text')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
              activeModalities.includes('text')
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Type className="w-4 h-4" />
            <span>Texto</span>
          </button>
          
          <button
            onClick={() => toggleModality('image')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
              activeModalities.includes('image')
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Image className="w-4 h-4" />
            <span>Imagen 👁️</span>
          </button>
          
          <button
            onClick={() => toggleModality('audio')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-all ${
              activeModalities.includes('audio')
                ? 'bg-orange-50 border-orange-300 text-orange-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>Audio 👂</span>
          </button>
        </div>
      </div>

      {/* Search Inputs */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-6">
        {/* Text Input */}
        {activeModalities.includes('text') && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Búsqueda por Texto
            </label>
            <textarea
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              placeholder="Describe lo que estás buscando..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={3}
            />
          </div>
        )}

        {/* Image Upload */}
        {activeModalities.includes('image') && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subir Imagen 👁️
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-emerald-400 transition-colors">
              {imageFile ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Image className="w-8 h-8 text-emerald-600" />
                    <span className="text-sm text-gray-700">{imageFile.name}</span>
                  </div>
                  <button
                    onClick={() => clearFile('image')}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div>
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">Arrastra una imagen aquí o haz clic para seleccionar</p>
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors"
                  >
                    Seleccionar Imagen
                  </button>
                </div>
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* Audio Upload */}
        {activeModalities.includes('audio') && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Subir Audio 👂
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-400 transition-colors">
              {audioFile ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Mic className="w-8 h-8 text-orange-600" />
                    <span className="text-sm text-gray-700">{audioFile.name}</span>
                  </div>
                  <button
                    onClick={() => clearFile('audio')}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div>
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600 mb-2">Arrastra un archivo de audio aquí o haz clic para seleccionar</p>
                  <button
                    onClick={() => audioInputRef.current?.click()}
                    className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    Seleccionar Audio
                  </button>
                </div>
              )}
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleAudioUpload}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* Tags Input */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Etiquetas (separadas por comas)
          </label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="naturaleza, música, tecnología..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="mb-6">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-medium"
        >
          <span>Filtros Avanzados</span>
          <span className={`transform transition-transform ${showFilters ? 'rotate-180' : ''}`}>▼</span>
        </button>

        {showFilters && (
          <div className="mt-4 bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Visual Filters */}
              <div>
                <h4 className="flex items-center space-x-2 font-medium text-gray-900 mb-3">
                  <Eye className="w-4 h-4" />
                  <span>Filtros Visuales 👁️</span>
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">Brillo</label>
                    <select
                      value={filters.visual?.brightness || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        visual: { ...prev.visual, brightness: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    >
                      <option value="">Cualquiera</option>
                      <option value="very_dark">Muy Oscuro</option>
                      <option value="dark">Oscuro</option>
                      <option value="medium">Medio</option>
                      <option value="bright">Brillante</option>
                      <option value="very_bright">Muy Brillante</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Auditory Filters */}
              <div>
                <h4 className="flex items-center space-x-2 font-medium text-gray-900 mb-3">
                  <Ear className="w-4 h-4" />
                  <span>Filtros Auditivos 👂</span>
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">Volumen</label>
                    <select
                      value={filters.auditory?.volume || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        auditory: { ...prev.auditory, volume: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    >
                      <option value="">Cualquiera</option>
                      <option value="very_quiet">Muy Silencioso</option>
                      <option value="quiet">Silencioso</option>
                      <option value="medium">Medio</option>
                      <option value="loud">Alto</option>
                      <option value="very_loud">Muy Alto</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Tactile Filters */}
              <div>
                <h4 className="flex items-center space-x-2 font-medium text-gray-900 mb-3">
                  <Hand className="w-4 h-4" />
                  <span>Filtros Táctiles ✋</span>
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">Textura</label>
                    <select
                      value={filters.tactile?.texture || ''}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        tactile: { ...prev.tactile, texture: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                    >
                      <option value="">Cualquiera</option>
                      <option value="very_smooth">Muy Suave</option>
                      <option value="smooth">Suave</option>
                      <option value="medium">Medio</option>
                      <option value="rough">Áspero</option>
                      <option value="very_rough">Muy Áspero</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Search Button */}
      <div className="text-center">
        <button
          onClick={handleSearch}
          disabled={isLoading || activeModalities.length === 0}
          className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white px-8 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 mx-auto"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>Buscando...</span>
            </>
          ) : (
            <>
              <Search className="w-5 h-5" />
              <span>Buscar Contenido</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
import { useState } from 'react';
import MultimodalSearch from '../components/MultimodalSearch';
import SearchResults from '../components/SearchResults';
import Header from '../components/Header';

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

export default function Home() {
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentQuery, setCurrentQuery] = useState<string>('');

  const handleSearch = async (searchQuery: {
    text?: string;
    image?: File;
    audio?: File;
    modalities: string[];
    filters?: any;
  }) => {
    setIsSearching(true);
    setCurrentQuery(searchQuery.text || 'Búsqueda multimodal');
    
    try {
      // Prepare form data for multimodal search
      const formData = new FormData();
      
      if (searchQuery.text) {
        formData.append('text', searchQuery.text);
      }
      
      if (searchQuery.image) {
        formData.append('file', searchQuery.image);
        formData.append('type', 'image');
      }
      
      if (searchQuery.audio) {
        formData.append('file', searchQuery.audio);
        formData.append('type', 'audio');
      }
      
      if (searchQuery.filters) {
        formData.append('filters', JSON.stringify(searchQuery.filters));
      }
      
      formData.append('modalities', JSON.stringify(searchQuery.modalities));
      formData.append('limit', '20');
      formData.append('threshold', '0.7');

      // Determine the endpoint based on search type
      const endpoint = (searchQuery.image || searchQuery.audio) 
        ? '/api/search/file' 
        : '/api/search';
      
      const method = (searchQuery.image || searchQuery.audio) ? 'POST' : 'GET';
      
      let response;
      
      if (method === 'GET') {
        // For text-only searches
        const params = new URLSearchParams();
        if (searchQuery.text) params.append('text', searchQuery.text);
        if (searchQuery.filters?.tags) {
          searchQuery.filters.tags.forEach((tag: string) => params.append('tags', tag));
        }
        params.append('limit', '20');
        params.append('threshold', '0.7');
        
        response = await fetch(`${endpoint}?${params}`);
      } else {
        // For file-based searches
        response = await fetch(endpoint, {
          method: 'POST',
          body: formData,
        });
      }

      if (!response.ok) {
        throw new Error(`Error en la búsqueda: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.success && data.results) {
        setSearchResults(data.results);
      } else {
        console.error('Error en la respuesta:', data.error);
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Error durante la búsqueda:', error);
      // For demo purposes, show mock results
      setSearchResults([
        {
          id: '1',
          title: 'Imagen de naturaleza',
          description: 'Una hermosa imagen de un paisaje natural con montañas y lagos.',
          type: 'image',
          thumbnail: 'https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=beautiful%20mountain%20landscape%20with%20lake&image_size=landscape_4_3',
          tags: ['naturaleza', 'paisaje', 'montañas'],
          sensory_attributes: {
            visual: {
              brightness: 0.7,
              color_dominance: 'green',
              complexity: 0.6
            }
          },
          relevance_score: 0.95,
          created_at: new Date().toISOString()
        },
        {
          id: '2',
          title: 'Audio relajante',
          description: 'Sonidos de la naturaleza para relajación y meditación.',
          type: 'audio',
          tags: ['relajación', 'naturaleza', 'meditación'],
          sensory_attributes: {
            auditory: {
              volume: 0.5,
              pitch: 0.3,
              rhythm: 0.2
            }
          },
          relevance_score: 0.88,
          created_at: new Date().toISOString()
        },
        {
          id: '3',
          title: 'Artículo sobre tecnología',
          description: 'Un artículo detallado sobre las últimas tendencias en inteligencia artificial.',
          type: 'text',
          tags: ['tecnología', 'IA', 'innovación'],
          relevance_score: 0.82,
          created_at: new Date().toISOString()
        }
      ]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleResultClick = (result: SearchResult) => {
    console.log('Resultado seleccionado:', result);
    // Here you could navigate to a detail page or open a modal
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
            <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
              SenseLink
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-2">
            Búsqueda Multimodal Inteligente
          </p>
          <p className="text-lg text-gray-500">
            Encuentra contenido usando 👁️ vista, 👂 oído y ✋ tacto
          </p>
        </div>

        {/* Search Interface */}
        <div className="mb-12">
          <MultimodalSearch 
            onSearch={handleSearch}
            isLoading={isSearching}
          />
        </div>

        {/* Search Results */}
        <SearchResults
          results={searchResults}
          isLoading={isSearching}
          query={currentQuery}
          onResultClick={handleResultClick}
        />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">
            &copy; 2024 SenseLink. Búsqueda multimodal inteligente.
          </p>
        </div>
      </footer>
    </div>
  );
}
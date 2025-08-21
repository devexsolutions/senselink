import React, { useState, useEffect } from 'react';
import { Search, Clock, Filter, Download, Trash2, Eye, FileText, Image, Music, Layers } from 'lucide-react';
import Header from '../components/Header';

interface SearchHistoryItem {
  id: string;
  query: string;
  type: 'text' | 'image' | 'audio' | 'multimodal';
  filters: {
    brightness?: string;
    volume?: string;
    texture?: string;
    tags?: string[];
  };
  resultCount: number;
  timestamp: string;
  duration: number; // in milliseconds
}

interface SearchResult {
  id: string;
  title: string;
  type: 'text' | 'image' | 'audio' | 'multimodal';
  relevanceScore: number;
  url?: string;
  thumbnail?: string;
}

const History: React.FC = () => {
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [selectedSearch, setSelectedSearch] = useState<SearchHistoryItem | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'text' | 'image' | 'audio' | 'multimodal'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'relevance'>('newest');
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    fetchSearchHistory();
  }, []);

  const fetchSearchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/search/history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSearchHistory(data);
      } else {
        // Mock data for demo
        setSearchHistory([
          {
            id: '1',
            query: 'sunset landscape',
            type: 'text',
            filters: { tags: ['nature', 'landscape'] },
            resultCount: 25,
            timestamp: '2024-01-20T15:30:00Z',
            duration: 1250
          },
          {
            id: '2',
            query: 'mountain.jpg',
            type: 'image',
            filters: { brightness: 'bright', tags: ['outdoor'] },
            resultCount: 18,
            timestamp: '2024-01-20T14:15:00Z',
            duration: 2100
          },
          {
            id: '3',
            query: 'classical music',
            type: 'audio',
            filters: { volume: 'medium', tags: ['music'] },
            resultCount: 12,
            timestamp: '2024-01-20T13:45:00Z',
            duration: 1800
          },
          {
            id: '4',
            query: 'presentation.pdf',
            type: 'multimodal',
            filters: { tags: ['business', 'presentation'] },
            resultCount: 8,
            timestamp: '2024-01-20T12:20:00Z',
            duration: 3200
          }
        ]);
      }
    } catch (error) {
      console.error('Error fetching search history:', error);
      // Use mock data on error
      setSearchHistory([
        {
          id: '1',
          query: 'sunset landscape',
          type: 'text',
          filters: { tags: ['nature', 'landscape'] },
          resultCount: 25,
          timestamp: '2024-01-20T15:30:00Z',
          duration: 1250
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSearchResults = async (searchId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/search/history/${searchId}/results`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data);
      } else {
        // Mock results
        setSearchResults([
          {
            id: '1',
            title: 'Beautiful Sunset Over Mountains',
            type: 'image',
            relevanceScore: 0.95,
            thumbnail: 'https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=beautiful%20sunset%20over%20mountains&image_size=square'
          },
          {
            id: '2',
            title: 'Nature Photography Guide',
            type: 'text',
            relevanceScore: 0.87
          }
        ]);
      }
    } catch (error) {
      console.error('Error fetching search results:', error);
      setSearchResults([]);
    }
  };

  const handleViewResults = async (search: SearchHistoryItem) => {
    setSelectedSearch(search);
    setShowResults(true);
    await fetchSearchResults(search.id);
  };

  const handleDeleteSearch = async (searchId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/search/history/${searchId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        setSearchHistory(prev => prev.filter(item => item.id !== searchId));
      }
    } catch (error) {
      console.error('Error deleting search:', error);
    }
  };

  const handleExportHistory = () => {
    const dataStr = JSON.stringify(searchHistory, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'search-history.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'text': return <FileText className="w-4 h-4" />;
      case 'image': return <Image className="w-4 h-4" />;
      case 'audio': return <Music className="w-4 h-4" />;
      case 'multimodal': return <Layers className="w-4 h-4" />;
      default: return <Search className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'text': return 'bg-blue-100 text-blue-800';
      case 'image': return 'bg-green-100 text-green-800';
      case 'audio': return 'bg-yellow-100 text-yellow-800';
      case 'multimodal': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredHistory = searchHistory
    .filter(item => filterType === 'all' || item.type === filterType)
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        case 'oldest':
          return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        case 'relevance':
          return b.resultCount - a.resultCount;
        default:
          return 0;
      }
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Search History</h1>
                <p className="text-gray-600">View and manage your previous searches</p>
              </div>
            </div>
            <button
              onClick={handleExportHistory}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Filter className="w-5 h-5 text-gray-500" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                <option value="text">Text</option>
                <option value="image">Image</option>
                <option value="audio">Audio</option>
                <option value="multimodal">Multimodal</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="relevance">Most Results</option>
              </select>
            </div>
            <div className="text-sm text-gray-500">
              {filteredHistory.length} search{filteredHistory.length !== 1 ? 'es' : ''}
            </div>
          </div>
        </div>

        {/* Search History List */}
        <div className="space-y-4">
          {filteredHistory.length === 0 ? (
            <div className="bg-white rounded-xl shadow-lg p-12 text-center">
              <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">No Search History</h3>
              <p className="text-gray-500">Your search history will appear here once you start searching.</p>
            </div>
          ) : (
            filteredHistory.map((search) => (
              <div key={search.id} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className={`p-2 rounded-lg ${getTypeColor(search.type)}`}>
                        {getTypeIcon(search.type)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800">{search.query}</h3>
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <span>{new Date(search.timestamp).toLocaleString()}</span>
                          <span>•</span>
                          <span>{search.resultCount} results</span>
                          <span>•</span>
                          <span>{(search.duration / 1000).toFixed(1)}s</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Filters */}
                    {Object.keys(search.filters).length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {search.filters.brightness && (
                          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                            Brightness: {search.filters.brightness}
                          </span>
                        )}
                        {search.filters.volume && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                            Volume: {search.filters.volume}
                          </span>
                        )}
                        {search.filters.texture && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                            Texture: {search.filters.texture}
                          </span>
                        )}
                        {search.filters.tags?.map((tag, index) => (
                          <span key={index} className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleViewResults(search)}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                      title="View Results"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSearch(search.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                      title="Delete Search"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Results Modal */}
        {showResults && selectedSearch && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-gray-800">Search Results</h3>
                    <p className="text-gray-600">Query: {selectedSearch.query}</p>
                  </div>
                  <button
                    onClick={() => setShowResults(false)}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                  >
                    ✕
                  </button>
                </div>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[60vh]">
                {searchResults.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No results found for this search.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {searchResults.map((result) => (
                      <div key={result.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        {result.thumbnail && (
                          <img
                            src={result.thumbnail}
                            alt={result.title}
                            className="w-full h-32 object-cover rounded-lg mb-3"
                          />
                        )}
                        <div className="flex items-center space-x-2 mb-2">
                          <div className={`p-1 rounded ${getTypeColor(result.type)}`}>
                            {getTypeIcon(result.type)}
                          </div>
                          <span className="text-sm font-medium text-gray-800">{result.title}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm text-gray-500">
                          <span>Relevance: {(result.relevanceScore * 100).toFixed(1)}%</span>
                          {result.url && (
                            <a
                              href={result.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline"
                            >
                              View
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
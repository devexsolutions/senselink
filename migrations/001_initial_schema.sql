-- SenseLink Database Schema
-- Initial migration to create all necessary tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    subscription_plan VARCHAR(50) DEFAULT 'free' CHECK (subscription_plan IN ('free', 'premium', 'enterprise')),
    is_active BOOLEAN DEFAULT true,
    preferences JSONB DEFAULT '{}',
    search_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Content table
CREATE TABLE IF NOT EXISTS content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('image', 'audio', 'video', 'text', 'multimodal')),
    file_path VARCHAR(500),
    file_size BIGINT,
    mime_type VARCHAR(100),
    tags TEXT[] DEFAULT '{}',
    is_public BOOLEAN DEFAULT false,
    
    -- Sensory attributes
    sensory_attributes JSONB DEFAULT '{}',
    
    -- Embedding vectors (stored as arrays)
    text_embedding FLOAT8[],
    image_embedding FLOAT8[],
    audio_embedding FLOAT8[],
    multimodal_embedding FLOAT8[],
    
    -- AI analysis results
    ai_analysis JSONB DEFAULT '{}',
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Search history table
CREATE TABLE IF NOT EXISTS search_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    query_type VARCHAR(50) NOT NULL CHECK (query_type IN ('text', 'image', 'audio', 'multimodal')),
    filters JSONB DEFAULT '{}',
    results_count INTEGER DEFAULT 0,
    results JSONB DEFAULT '[]',
    search_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- User sessions table (for JWT token management)
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Content analytics table
CREATE TABLE IF NOT EXISTS content_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('view', 'download', 'share', 'like', 'search_result')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- System settings table
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(255) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_subscription ON users(subscription_plan);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- Content indexes
CREATE INDEX IF NOT EXISTS idx_content_user_id ON content(user_id);
CREATE INDEX IF NOT EXISTS idx_content_type ON content(content_type);
CREATE INDEX IF NOT EXISTS idx_content_public ON content(is_public);
CREATE INDEX IF NOT EXISTS idx_content_created_at ON content(created_at);
CREATE INDEX IF NOT EXISTS idx_content_tags ON content USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_content_sensory ON content USING GIN(sensory_attributes);
CREATE INDEX IF NOT EXISTS idx_content_metadata ON content USING GIN(metadata);
CREATE INDEX IF NOT EXISTS idx_content_ai_analysis ON content USING GIN(ai_analysis);

-- Search history indexes
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_query_type ON search_history(query_type);
CREATE INDEX IF NOT EXISTS idx_search_history_created_at ON search_history(created_at);
CREATE INDEX IF NOT EXISTS idx_search_history_query ON search_history USING GIN(to_tsvector('english', query));
CREATE INDEX IF NOT EXISTS idx_search_history_filters ON search_history USING GIN(filters);

-- User sessions indexes
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);

-- Content analytics indexes
CREATE INDEX IF NOT EXISTS idx_content_analytics_content_id ON content_analytics(content_id);
CREATE INDEX IF NOT EXISTS idx_content_analytics_user_id ON content_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_content_analytics_action ON content_analytics(action);
CREATE INDEX IF NOT EXISTS idx_content_analytics_created_at ON content_analytics(created_at);

-- System settings indexes
CREATE INDEX IF NOT EXISTS idx_system_settings_updated_at ON system_settings(updated_at);

-- Create functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_updated_at BEFORE UPDATE ON content
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default system settings
INSERT INTO system_settings (key, value, description) VALUES
    ('max_file_size', '"104857600"', 'Maximum file size in bytes (100MB)'),
    ('allowed_file_types', '["image/jpeg", "image/png", "image/gif", "image/webp", "audio/mpeg", "audio/wav", "audio/ogg", "video/mp4", "video/webm", "text/plain", "text/markdown", "application/pdf"]', 'Allowed MIME types for file uploads'),
    ('rate_limit_search', '100', 'Search requests per hour per user'),
    ('rate_limit_upload', '50', 'Upload requests per hour per user'),
    ('rate_limit_auth', '5', 'Authentication attempts per 15 minutes'),
    ('embedding_dimensions', '{"text": 1536, "image": 512, "audio": 768, "multimodal": 1024}', 'Embedding vector dimensions for different modalities'),
    ('ai_services_enabled', '{"openai": true, "huggingface": true}', 'Enabled AI services'),
    ('search_result_limit', '50', 'Maximum number of search results per query'),
    ('cache_ttl_search', '3600', 'Search results cache TTL in seconds'),
    ('cache_ttl_suggestions', '1800', 'Search suggestions cache TTL in seconds')
ON CONFLICT (key) DO NOTHING;

-- Create a view for user statistics
CREATE OR REPLACE VIEW user_stats AS
SELECT 
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.subscription_plan,
    u.search_count,
    u.created_at,
    COUNT(DISTINCT c.id) as content_count,
    COUNT(DISTINCT sh.id) as search_history_count,
    COUNT(DISTINCT ca.id) as analytics_count,
    MAX(sh.created_at) as last_search_at,
    MAX(c.created_at) as last_content_at
FROM users u
LEFT JOIN content c ON u.id = c.user_id
LEFT JOIN search_history sh ON u.id = sh.user_id
LEFT JOIN content_analytics ca ON u.id = ca.user_id
GROUP BY u.id, u.email, u.full_name, u.role, u.subscription_plan, u.search_count, u.created_at;

-- Create a view for content statistics
CREATE OR REPLACE VIEW content_stats AS
SELECT 
    content_type,
    COUNT(*) as total_count,
    COUNT(CASE WHEN is_public = true THEN 1 END) as public_count,
    COUNT(CASE WHEN is_public = false THEN 1 END) as private_count,
    AVG(file_size) as avg_file_size,
    SUM(file_size) as total_file_size,
    MIN(created_at) as first_created_at,
    MAX(created_at) as last_created_at
FROM content
GROUP BY content_type;

-- Create a view for search analytics
CREATE OR REPLACE VIEW search_analytics AS
SELECT 
    query_type,
    COUNT(*) as total_searches,
    COUNT(DISTINCT user_id) as unique_users,
    AVG(results_count) as avg_results_count,
    AVG(search_time_ms) as avg_search_time_ms,
    MIN(created_at) as first_search_at,
    MAX(created_at) as last_search_at
FROM search_history
GROUP BY query_type;

-- Create function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM user_sessions WHERE expires_at < CURRENT_TIMESTAMP;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create function to get popular search terms
CREATE OR REPLACE FUNCTION get_popular_search_terms(limit_count INTEGER DEFAULT 10)
RETURNS TABLE(term TEXT, search_count BIGINT) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        LOWER(TRIM(sh.query)) as term,
        COUNT(*) as search_count
    FROM search_history sh
    WHERE sh.created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
        AND LENGTH(TRIM(sh.query)) > 2
    GROUP BY LOWER(TRIM(sh.query))
    ORDER BY COUNT(*) DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Create function to update user search count
CREATE OR REPLACE FUNCTION increment_user_search_count(user_uuid UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE users 
    SET search_count = search_count + 1,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_app_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_app_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO your_app_user;

COMMIT;
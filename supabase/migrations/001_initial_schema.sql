-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create ENUM types
CREATE TYPE content_type AS ENUM ('image', 'audio', 'text', 'multimodal');
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- Create USER table
CREATE TABLE IF NOT EXISTS "USER" (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create CONTENT table
CREATE TABLE IF NOT EXISTS "CONTENT" (
    content_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type content_type NOT NULL,
    file_path VARCHAR(500),
    url VARCHAR(500),
    thumbnail_path VARCHAR(500),
    metadata JSONB,
    sensory_attributes JSONB,
    user_id UUID REFERENCES "USER"(user_id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create TAG table
CREATE TABLE IF NOT EXISTS "TAG" (
    tag_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create CONTENT_TAG junction table
CREATE TABLE IF NOT EXISTS "CONTENT_TAG" (
    content_id UUID REFERENCES "CONTENT"(content_id) ON DELETE CASCADE,
    tag_id UUID REFERENCES "TAG"(tag_id) ON DELETE CASCADE,
    PRIMARY KEY (content_id, tag_id)
);

-- Create CONTENT_EMBEDDING table
CREATE TABLE IF NOT EXISTS "CONTENT_EMBEDDING" (
    embedding_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID REFERENCES "CONTENT"(content_id) ON DELETE CASCADE,
    embedding_type VARCHAR(50) NOT NULL,
    vector_id VARCHAR(255),
    collection_name VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create SEARCH_HISTORY table
CREATE TABLE IF NOT EXISTS "SEARCH_HISTORY" (
    search_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES "USER"(user_id) ON DELETE CASCADE,
    query_text TEXT,
    query_type VARCHAR(50),
    filters JSONB,
    results_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create SEARCH_RESULT table
CREATE TABLE IF NOT EXISTS "SEARCH_RESULT" (
    result_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    search_id UUID REFERENCES "SEARCH_HISTORY"(search_id) ON DELETE CASCADE,
    content_id UUID REFERENCES "CONTENT"(content_id) ON DELETE CASCADE,
    relevance_score DECIMAL(5,4),
    rank_position INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_content_type ON "CONTENT"(type);
CREATE INDEX IF NOT EXISTS idx_content_user_id ON "CONTENT"(user_id);
CREATE INDEX IF NOT EXISTS idx_content_created_at ON "CONTENT"(created_at);
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON "SEARCH_HISTORY"(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_created_at ON "SEARCH_HISTORY"(created_at);
CREATE INDEX IF NOT EXISTS idx_content_embedding_content_id ON "CONTENT_EMBEDDING"(content_id);
CREATE INDEX IF NOT EXISTS idx_content_embedding_type ON "CONTENT_EMBEDDING"(embedding_type);
CREATE INDEX IF NOT EXISTS idx_tag_name ON "TAG"(name);

-- Create GIN indexes for JSONB columns
CREATE INDEX IF NOT EXISTS idx_content_metadata_gin ON "CONTENT" USING GIN(metadata);
CREATE INDEX IF NOT EXISTS idx_content_sensory_gin ON "CONTENT" USING GIN(sensory_attributes);
CREATE INDEX IF NOT EXISTS idx_search_filters_gin ON "SEARCH_HISTORY" USING GIN(filters);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "USER"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_content_updated_at BEFORE UPDATE ON "CONTENT"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert initial admin user (password: admin123)
INSERT INTO "USER" (username, email, password_hash, role) 
VALUES (
    'admin',
    'admin@senselink.com',
    '$2b$10$rQZ8kHWKtGkVQGOoVQGOoOQGOoVQGOoVQGOoVQGOoVQGOoVQGOoVQ',
    'admin'
) ON CONFLICT (email) DO NOTHING;

-- Insert predefined tags
INSERT INTO "TAG" (name, description) VALUES
    ('naturaleza', 'Contenido relacionado con la naturaleza y paisajes'),
    ('tecnología', 'Contenido sobre tecnología e innovación'),
    ('música', 'Contenido musical y sonoro'),
    ('arte', 'Contenido artístico y creativo'),
    ('educación', 'Contenido educativo y de aprendizaje'),
    ('deportes', 'Contenido deportivo y de actividad física'),
    ('ciencia', 'Contenido científico y de investigación'),
    ('viajes', 'Contenido sobre viajes y turismo'),
    ('comida', 'Contenido gastronómico y culinario'),
    ('salud', 'Contenido sobre salud y bienestar')
ON CONFLICT (name) DO NOTHING;

-- Enable Row Level Security (RLS)
ALTER TABLE "USER" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CONTENT" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SEARCH_HISTORY" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SEARCH_RESULT" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CONTENT_EMBEDDING" ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- USER policies
CREATE POLICY "Users can view their own profile" ON "USER"
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own profile" ON "USER"
    FOR UPDATE USING (auth.uid()::text = user_id::text);

-- CONTENT policies
CREATE POLICY "Anyone can view content" ON "CONTENT"
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own content" ON "CONTENT"
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own content" ON "CONTENT"
    FOR UPDATE USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own content" ON "CONTENT"
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- SEARCH_HISTORY policies
CREATE POLICY "Users can view their own search history" ON "SEARCH_HISTORY"
    FOR SELECT USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can insert their own search history" ON "SEARCH_HISTORY"
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own search history" ON "SEARCH_HISTORY"
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- SEARCH_RESULT policies
CREATE POLICY "Users can view search results for their searches" ON "SEARCH_RESULT"
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM "SEARCH_HISTORY" 
            WHERE "SEARCH_HISTORY".search_id = "SEARCH_RESULT".search_id 
            AND "SEARCH_HISTORY".user_id::text = auth.uid()::text
        )
    );

-- TAG and CONTENT_TAG policies (public read access)
CREATE POLICY "Anyone can view tags" ON "TAG"
    FOR SELECT USING (true);

CREATE POLICY "Anyone can view content tags" ON "CONTENT_TAG"
    FOR SELECT USING (true);

-- CONTENT_EMBEDDING policies
CREATE POLICY "Anyone can view content embeddings" ON "CONTENT_EMBEDDING"
    FOR SELECT USING (true);

CREATE POLICY "Users can manage embeddings for their content" ON "CONTENT_EMBEDDING"
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM "CONTENT" 
            WHERE "CONTENT".content_id = "CONTENT_EMBEDDING".content_id 
            AND "CONTENT".user_id::text = auth.uid()::text
        )
    );
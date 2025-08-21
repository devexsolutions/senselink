# SenseLink - Arquitectura Técnica

## 1. Architecture design

```mermaid
graph TD
    A[User Browser] --> B[React Frontend Application]
    B --> C[Node.js/Express Backend]
    C --> D[Qdrant Vector Database]
    C --> E[OpenAI/Hugging Face APIs]
    C --> F[Redis Cache]
    C --> G[PostgreSQL Database]
    C --> H[File Storage - AWS S3]
    
    subgraph "Frontend Layer"
        B
    end
    
    subgraph "Backend Layer"
        C
        F
    end
    
    subgraph "Data Layer"
        D
        G
    end
    
    subgraph "Storage Layer"
        H
    end
    
    subgraph "External Services"
        E
    end
```

## 2. Technology Description

* **Frontend**: React\@18 + TypeScript + Tailwind CSS + Vite + React Query

* **Backend**: Node.js\@18 + Express\@4 + TypeScript + Multer + JWT

* **Vector Database**: Qdrant\@1.7 para búsquedas de similitud vectorial

* **Database**: PostgreSQL\@15 para datos relacionales

* **Cache**: Redis\@7 para optimización de rendimiento

* **AI Services**: OpenAI GPT-4V, CLIP, Whisper APIs + Hugging Face Transformers

* **Storage**: AWS S3 para archivos multimedia

* **Authentication**: JWT + bcrypt para seguridad

## 3. Route definitions

| Route     | Purpose                                              |
| --------- | ---------------------------------------------------- |
| /         | Página principal con interfaz de búsqueda multimodal |
| /search   | Página de resultados de búsqueda con filtros         |
| /profile  | Perfil de usuario y configuraciones                  |
| /history  | Historial de búsquedas del usuario                   |
| /admin    | Panel de administración (solo admins)                |
| /api-docs | Documentación de la API                              |
| /login    | Página de inicio de sesión                           |
| /register | Página de registro de usuario                        |
| /pricing  | Planes de suscripción                                |

## 4. API definitions

### 4.1 Core API

**Autenticación de usuarios**

```
POST /api/auth/login
```

Request:

| Param Name | Param Type | isRequired | Description            |
| ---------- | ---------- | ---------- | ---------------------- |
| email      | string     | true       | Email del usuario      |
| password   | string     | true       | Contraseña del usuario |

Response:

| Param Name | Param Type | Description                    |
| ---------- | ---------- | ------------------------------ |
| token      | string     | JWT token para autenticación   |
| user       | object     | Información del usuario        |
| expiresIn  | number     | Tiempo de expiración del token |

Example:

```json
{
  "email": "usuario@example.com",
  "password": "password123"
}
```

**Búsqueda multimodal**

```
POST /api/search/multimodal
```

Request:

| Param Name | Param Type | isRequired | Description                                    |
| ---------- | ---------- | ---------- | ---------------------------------------------- |
| query      | string     | false      | Texto de búsqueda                              |
| image      | file       | false      | Archivo de imagen                              |
| audio      | file       | false      | Archivo de audio                               |
| modalities | array      | true       | Modalidades a usar \['text', 'image', 'audio'] |
| filters    | object     | false      | Filtros adicionales                            |
| limit      | number     | false      | Número máximo de resultados (default: 20)      |

Response:

| Param Name  | Param Type | Description                          |
| ----------- | ---------- | ------------------------------------ |
| results     | array      | Array de resultados encontrados      |
| total       | number     | Total de resultados disponibles      |
| queryTime   | number     | Tiempo de procesamiento en ms        |
| suggestions | array      | Sugerencias de búsqueda relacionadas |

**Subir contenido**

```
POST /api/content/upload
```

Request:

| Param Name  | Param Type | isRequired | Description               |
| ----------- | ---------- | ---------- | ------------------------- |
| file        | file       | true       | Archivo multimedia        |
| title       | string     | true       | Título del contenido      |
| description | string     | false      | Descripción del contenido |
| tags        | array      | false      | Etiquetas del contenido   |
| category    | string     | true       | Categoría del contenido   |

Response:

| Param Name | Param Type | Description                            |
| ---------- | ---------- | -------------------------------------- |
| contentId  | string     | ID único del contenido subido          |
| vectorId   | string     | ID del vector en Qdrant                |
| url        | string     | URL del archivo almacenado             |
| embeddings | object     | Embeddings generados para el contenido |

**Obtener historial de búsquedas**

```
GET /api/user/search-history
```

Request:

| Param Name | Param Type | isRequired | Description                         |
| ---------- | ---------- | ---------- | ----------------------------------- |
| page       | number     | false      | Número de página (default: 1)       |
| limit      | number     | false      | Resultados por página (default: 10) |
| startDate  | string     | false      | Fecha de inicio (ISO string)        |
| endDate    | string     | false      | Fecha de fin (ISO string)           |

Response:

| Param Name | Param Type | Description                          |
| ---------- | ---------- | ------------------------------------ |
| searches   | array      | Array de búsquedas anteriores        |
| pagination | object     | Información de paginación            |
| stats      | object     | Estadísticas de búsqueda del usuario |

## 5. Server architecture diagram

```mermaid
graph TD
    A[Client / Frontend] --> B[API Gateway / Rate Limiter]
    B --> C[Authentication Middleware]
    C --> D[Controller Layer]
    D --> E[Service Layer]
    E --> F[Repository Layer]
    F --> G[(PostgreSQL)]
    E --> H[Vector Service]
    H --> I[(Qdrant)]
    E --> J[AI Processing Service]
    J --> K[OpenAI/HuggingFace APIs]
    E --> L[Cache Service]
    L --> M[(Redis)]
    E --> N[File Service]
    N --> O[AWS S3]
    
    subgraph "Server Architecture"
        B
        C
        D
        E
        F
        H
        J
        L
        N
    end
```

## 6. Data model

### 6.1 Data model definition

```mermaid
erDiagram
    USER ||--o{ SEARCH_HISTORY : performs
    USER ||--o{ CONTENT : uploads
    CONTENT ||--o{ SEARCH_RESULT : appears_in
    SEARCH_HISTORY ||--o{ SEARCH_RESULT : contains
    CONTENT ||--o{ CONTENT_EMBEDDING : has
    CONTENT ||--o{ CONTENT_TAG : tagged_with
    TAG ||--o{ CONTENT_TAG : applied_to
    
    USER {
        uuid id PK
        string email UK
        string password_hash
        string name
        string role
        string subscription_plan
        integer search_count
        timestamp created_at
        timestamp updated_at
    }
    
    CONTENT {
        uuid id PK
        uuid user_id FK
        string title
        text description
        string file_url
        string file_type
        string content_type
        json metadata
        string qdrant_point_id
        timestamp created_at
        timestamp updated_at
    }
    
    SEARCH_HISTORY {
        uuid id PK
        uuid user_id FK
        text query_text
        string image_url
        string audio_url
        json modalities_used
        json filters_applied
        integer results_count
        float query_time_ms
        timestamp created_at
    }
    
    SEARCH_RESULT {
        uuid id PK
        uuid search_id FK
        uuid content_id FK
        float similarity_score
        integer rank_position
        json metadata
    }
    
    CONTENT_EMBEDDING {
        uuid id PK
        uuid content_id FK
        string embedding_type
        vector embedding_vector
        json model_metadata
        timestamp created_at
    }
    
    TAG {
        uuid id PK
        string name UK
        string category
        string color
        timestamp created_at
    }
    
    CONTENT_TAG {
        uuid content_id FK
        uuid tag_id FK
        float confidence_score
        timestamp created_at
    }
```

### 6.2 Data Definition Language

**Tabla de Usuarios (users)**

```sql
-- Crear tabla de usuarios
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'basic' CHECK (role IN ('basic', 'premium', 'admin')),
    subscription_plan VARCHAR(20) DEFAULT 'free' CHECK (subscription_plan IN ('free', 'basic', 'premium')),
    search_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**Tabla de Contenido (content)**

```sql
-- Crear tabla de contenido
CREATE TABLE content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    content_type VARCHAR(20) CHECK (content_type IN ('image', 'audio', 'video', 'text')),
    metadata JSONB DEFAULT '{}',
    qdrant_point_id VARCHAR(100) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices
CREATE INDEX idx_content_user_id ON content(user_id);
CREATE INDEX idx_content_type ON content(content_type);
CREATE INDEX idx_content_created_at ON content(created_at DESC);
CREATE INDEX idx_content_qdrant_point ON content(qdrant_point_id);
```

**Tabla de Historial de Búsquedas (search\_history)**

```sql
-- Crear tabla de historial de búsquedas
CREATE TABLE search_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    query_text TEXT,
    image_url VARCHAR(500),
    audio_url VARCHAR(500),
    modalities_used JSONB NOT NULL DEFAULT '[]',
    filters_applied JSONB DEFAULT '{}',
    results_count INTEGER DEFAULT 0,
    query_time_ms FLOAT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices
CREATE INDEX idx_search_history_user_id ON search_history(user_id);
CREATE INDEX idx_search_history_created_at ON search_history(created_at DESC);
CREATE INDEX idx_search_history_modalities ON search_history USING GIN(modalities_used);
```

**Configuración de Qdrant Collections**

```python
# Configuración de colecciones en Qdrant
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, CollectionInfo

# Colección para embeddings de imágenes
client.create_collection(
    collection_name="image_embeddings",
    vectors_config=VectorParams(size=512, distance=Distance.COSINE)
)

# Colección para embeddings de audio
client.create_collection(
    collection_name="audio_embeddings",
    vectors_config=VectorParams(size=768, distance=Distance.COSINE)
)

# Colección para embeddings de texto
client.create_collection(
    collection_name="text_embeddings",
    vectors_config=VectorParams(size=1536, distance=Distance.COSINE)
)

# Colección para embeddings multimodales
client.create_collection(
    collection_name="multimodal_embeddings",
    vectors_config=VectorParams(size=1024, distance=Distance.COSINE)
)
```

**Datos iniciales**

```sql
-- Insertar usuario administrador
INSERT INTO users (email, password_hash, name, role, subscription_plan)
VALUES (
    'admin@senselink.com',
    '$2b$10$example_hash_here',
    'Administrador SenseLink',
    'admin',
    'premium'
);

-- Insertar tags predefinidas
INSERT INTO tags (name, category, color) VALUES
    ('Naturaleza', 'visual', '#10B981'),
    ('Música', 'audio', '#3B82F6'),
    ('Tecnología', 'general', '#8B5CF6'),
    ('Arte', 'visual', '#F59E0B'),
    ('Educación', 'general', '#E
```


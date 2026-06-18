# Architecture Diagrams — Linknest

## System Architecture

```mermaid
graph TD
    Ext[Browser Extension\nChrome / Firefox] -->|sync bookmarks| API[Next.js API Routes]
    User[User Browser] --> Web[Linknest Dashboard\nNext.js App]
    
    Web --> Search[Semantic Search]
    Web --> Collections[Collections]
    Web --> Analytics[Bookmark Analytics]
    Web --> DeadLink[Dead Link Checker]
    
    API --> DB[(PostgreSQL\n+ pgvector)]
    API --> Embed[OpenAI Embeddings\ntext-embedding-3-small]
    API --> Claude[Claude\nAuto-tagging + Summary]
    
    Search --> DB
```

## Bookmark Sync Pipeline

```mermaid
sequenceDiagram
    participant Ext as Browser Extension
    participant API as /api/sync
    participant DB as PostgreSQL
    participant AI as OpenAI Embeddings

    Ext->>API: POST bookmarks batch
    API->>DB: Upsert bookmarks (URL dedup)
    API->>AI: Generate embedding per bookmark
    AI-->>API: embedding vectors
    API->>DB: Store vectors in pgvector
    API-->>Ext: Sync complete
```

## Semantic Search Flow

```mermaid
flowchart LR
    A[User types query] --> B[Generate query embedding\nvia OpenAI]
    B --> C[pgvector similarity search\ncosine distance]
    C --> D[Top-K results ranked by score]
    D --> E[Render bookmark cards]
```

## Data Model

```mermaid
erDiagram
    BOOKMARK {
        uuid id PK
        uuid user_id FK
        text url
        text title
        text description
        text[] tags
        text collection_id FK
        vector embedding
        boolean is_dead
        timestamptz bookmarked_at
        timestamptz last_checked
    }
    COLLECTION {
        uuid id PK
        uuid user_id FK
        text name
        text color
    }
    BOOKMARK }o--|| COLLECTION : belongs_to
```

## Dead Link Detection

```mermaid
flowchart TD
    A[Scheduled job\nor manual trigger] --> B[Fetch all bookmarks]
    B --> C[HEAD request to each URL]
    C --> D{Status code?}
    D -->|200-299| E[Mark as alive]
    D -->|404 / timeout| F[Mark as dead]
    F --> G[Show in dashboard\nwith one-click delete]
```

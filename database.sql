CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Music Logic/Metadata table
CREATE TABLE music_logic (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    artist VARCHAR(100),
    genre VARCHAR(50),
    mood VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Music Files table
CREATE TABLE music_files (
    id SERIAL PRIMARY KEY,
    music_logic_id INTEGER REFERENCES music_logic(id),
    audio_url TEXT NOT NULL,
    banner_url TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Music table
CREATE TABLE music (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    artist VARCHAR(100),
    genre VARCHAR(50),
    audio_url TEXT NOT NULL,
    banner_url TEXT
);

-- Jam sessions table
CREATE TABLE jam_sessions (
    id SERIAL PRIMARY KEY,
    creator_id INTEGER REFERENCES users(id),
    session_link VARCHAR(255) UNIQUE NOT NULL,
    current_music_id INTEGER REFERENCES music(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Jam participants table
CREATE TABLE jam_participants (
    id SERIAL PRIMARY KEY,
    jam_id INTEGER REFERENCES jam_sessions(id),
    user_id INTEGER REFERENCES users(id),
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

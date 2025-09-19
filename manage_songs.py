import psycopg2
import os

# --- Song Data ---
# IMPORTANT: Replace the placeholder URLs with your actual URLs after uploading the files.
songs_to_upload = [
    {
        "title": "Guzara",
        "artist": "Garry Sandhu",
        "genre": "Punjabi Pop",
        "mood": "Upbeat",
        "audio_url": "https://github.com/jagdalepatil2002/MusicPlayer/blob/main/Guzaara%20Baaghi%204%20320%20Kbps.mp3", # <-- REPLACE THIS
        "banner_url": "https://github.com/jagdalepatil2002/MusicPlayer/blob/main/Guzaara.jpg" # <-- REPLACE THIS
    },
    {
        "title": "Morni",
        "artist": "Sunanda Sharma",
        "genre": "Punjabi Folk",
        "mood": "Energetic",
        "audio_url": "https://github.com/jagdalepatil2002/MusicPlayer/blob/main/Morni%20Darshan%20Raval%20320%20Kbps.mp3",   # <-- REPLACE THIS
        "banner_url": "https://github.com/jagdalepatil2002/MusicPlayer/blob/main/Morni.jpg"  # <-- REPLACE THIS
    }
]

def upload_songs():
    """Connects to the database and uploads song metadata."""
    try:
        conn = psycopg2.connect(os.getenv('DATABASE_PUBLIC_URL'))
        cur = conn.cursor()
        print("Database connection successful.")

        for song in songs_to_upload:
            # Check if the song already exists to avoid duplicates
            cur.execute("SELECT id FROM music_logic WHERE title = %s AND artist = %s", (song["title"], song["artist"]))
            if cur.fetchone():
                print(f"Song '{song['title']}' by {song['artist']} already exists. Skipping.")
                continue

            # 1. Insert song metadata into music_logic
            cur.execute("""
                INSERT INTO music_logic (title, artist, genre, mood)
                VALUES (%s, %s, %s, %s) RETURNING id
            """, (song["title"], song["artist"], song["genre"], song["mood"]))
            music_logic_id = cur.fetchone()[0]
            print(f"Inserted '{song['title']}' into music_logic with ID: {music_logic_id}")

            # 2. Insert file URLs into music_files
            cur.execute("""
                INSERT INTO music_files (music_logic_id, audio_url, banner_url)
                VALUES (%s, %s, %s)
            """, (music_logic_id, song["audio_url"], song["banner_url"]))
            print(f"Inserted file URLs for '{song['title']}'.")

        conn.commit()
        print("\nUpload complete! All songs processed.")

    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        if 'cur' in locals() and cur:
            cur.close()
        if 'conn' in locals() and conn:
            conn.close()
        print("Database connection closed.")

if __name__ == "__main__":
    # Ensure the DATABASE_PUBLIC_URL is set, otherwise psycopg2 will fail
    if not os.getenv('DATABASE_PUBLIC_URL'):
        print("Error: DATABASE_PUBLIC_URL environment variable is not set.")
        print("Please set it before running the script, e.g.:")
        print('$env:DATABASE_PUBLIC_URL="your_connection_string"; python upload_new_songs.py')
    else:
        upload_songs()

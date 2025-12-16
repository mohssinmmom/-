# AI Video Generator

A full-stack application that generates music videos from audio files using Pexels stock footage.

## Architecture

- **Frontend**: React (Uploads audio, selects style)
- **Backend**: Node.js + Express (Handles business logic)
- **Processing**: Native FFmpeg (Stitches video, syncs audio)

## Prerequisites

1. **Node.js** (v18+)
2. **FFmpeg**: Must be installed on your system and available in the system PATH.
   - Mac: `brew install ffmpeg`
   - Windows: `winget install ffmpeg` or download from website.
   - Linux: `sudo apt install ffmpeg`

## Setup

1. Clone the repository.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root directory:
   ```env
   PEXELS_API_KEY=your_actual_key_here
   PORT=3000
   ```
4. Start the server:
   ```bash
   npm start
   ```

## Usage

1. Open `http://localhost:5173` (or your frontend dev URL).
2. Upload an MP3/WAV file.
3. Select a style.
4. Click Generate.
5. The backend will fetch videos, process them with FFmpeg, and return a download link.

## Troubleshooting

- **Server Connection Failed**: Ensure `node server.js` is running.
- **FFmpeg Error**: Ensure running `ffmpeg -version` in your terminal works.

import express from 'express';
import multer from 'multer';
import ffmpeg from 'fluent-ffmpeg';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Config
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT || 3000;
const PEXELS_API_KEY = process.env.PEXELS_API_KEY;

// Setup App
const app = express();
app.use(cors());
app.use(express.static('public')); // Serve generated videos
app.use(express.json());

// Setup Uploads
const upload = multer({ dest: 'uploads/' });

// Ensure directories exist
['uploads', 'temp', 'public'].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
});

// Helper: Get Audio Duration
const getDuration = (filePath) => {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(filePath, (err, metadata) => {
            if (err) reject(err);
            else resolve(metadata.format.duration);
        });
    });
};

// Helper: Map Style to Pexels Query
const getStyleQuery = (style) => {
    const map = {
        cinematic: 'drone landscape cinematic',
        nature: 'forest nature calm',
        urban: 'city night traffic hyperlapse',
        motivational: 'fitness business success',
        tech: 'technology futuristic computer',
    };
    return map[style] || 'abstract background';
};

// Main Route
app.post('/api/generate-video', upload.single('audio'), async (req, res) => {
    if (!req.file || !req.body.style) {
        return res.status(400).json({ error: 'Missing audio file or style' });
    }

    if (!PEXELS_API_KEY) {
        return res.status(500).json({ error: 'Server configuration error: Pexels API Key missing' });
    }

    const audioPath = req.file.path;
    const style = req.body.style;
    const outputFileName = `video-${Date.now()}.mp4`;
    const outputPath = path.join(__dirname, 'public', outputFileName);

    try {
        console.log(`[Processing] Audio: ${req.file.originalname}, Style: ${style}`);

        // 1. Analyze Audio
        const duration = await getDuration(audioPath);
        console.log(`[Analysis] Duration: ${duration}s`);

        // 2. Fetch Pexels Videos
        // We need enough clips to cover the duration. Let's say 5s per clip.
        const CLIP_DURATION = 5;
        const clipsNeeded = Math.ceil(duration / CLIP_DURATION);
        const query = getStyleQuery(style);
        
        console.log(`[Pexels] Fetching ${clipsNeeded} clips for query: "${query}"`);
        
        const pexelsRes = await axios.get(`https://api.pexels.com/videos/search`, {
            params: { query, per_page: Math.min(clipsNeeded + 2, 15), orientation: 'landscape', size: 'medium' }, // fetch a few extras
            headers: { Authorization: PEXELS_API_KEY }
        });

        if (!pexelsRes.data.videos || pexelsRes.data.videos.length === 0) {
            throw new Error('No videos found on Pexels');
        }

        // 3. Download Clips
        const downloadedClips = [];
        const videos = pexelsRes.data.videos;

        for (let i = 0; i < Math.min(videos.length, clipsNeeded); i++) {
            const video = videos[i];
            // Prefer HD (720p/1080p) mp4
            const file = video.video_files.find(f => f.height >= 720 && f.file_type === 'video/mp4') || video.video_files[0];
            
            const clipPath = path.join('temp', `clip-${Date.now()}-${i}.mp4`);
            const writer = fs.createWriteStream(clipPath);
            
            const response = await axios({
                url: file.link,
                method: 'GET',
                responseType: 'stream'
            });

            response.data.pipe(writer);

            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', reject);
            });

            downloadedClips.push(clipPath);
        }

        console.log(`[Download] ${downloadedClips.length} clips downloaded.`);

        // 4. Process with FFmpeg
        // We will build a complex filter to scale all videos to 1280x720 and concat them
        const command = ffmpeg();

        // Add inputs
        downloadedClips.forEach(clip => command.input(clip));
        command.input(audioPath);

        // Build Filter Graph
        let filterComplex = '';
        let concatInputs = '';

        downloadedClips.forEach((clip, index) => {
            // Scale to 720p, pad if necessary, trim to CLIP_DURATION, set sar to 1/1
            filterComplex += `[${index}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,trim=duration=${CLIP_DURATION},setpts=PTS-STARTPTS[v${index}];`;
            concatInputs += `[v${index}]`;
        });

        // Concat visual streams
        filterComplex += `${concatInputs}concat=n=${downloadedClips.length}:v=1:a=0[outv]`;

        command
            .complexFilter(filterComplex)
            .outputOptions([
                '-map [outv]',       // Map generated video stream
                `-map ${downloadedClips.length}:a`, // Map the audio file (last input)
                '-c:v libx264',      // H.264 Video
                '-preset ultrafast', // Fast encoding
                '-c:a aac',          // AAC Audio
                '-shortest',         // Stop when the shortest stream ends (usually audio or video matches)
                '-movflags +faststart' // Optimize for web playback
            ])
            .output(outputPath)
            .on('end', () => {
                console.log('[FFmpeg] Processing finished!');
                
                // Cleanup temp files
                downloadedClips.forEach(p => fs.unlinkSync(p));
                fs.unlinkSync(audioPath);

                // Return URL
                res.json({ url: `http://localhost:${PORT}/${outputFileName}` });
            })
            .on('error', (err) => {
                console.error('[FFmpeg] Error:', err);
                res.status(500).json({ error: 'Video processing failed' });
            })
            .run();

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Ensure you have a .env file with PEXELS_API_KEY`);
});

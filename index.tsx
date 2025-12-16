import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { 
  Clapperboard, 
  Upload, 
  Music, 
  Video as VideoIcon, 
  Download, 
  AlertCircle, 
  Loader2,
  Wand2,
  Server
} from "lucide-react";

const App = () => {
  // State
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [videoStyle, setVideoStyle] = useState("cinematic");
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "complete" | "error">("idle");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!audioFile) {
      setErrorMessage("Please upload an audio file first.");
      return;
    }

    setStatus("uploading");
    setErrorMessage(null);
    setDownloadUrl(null);

    const formData = new FormData();
    formData.append("audio", audioFile);
    formData.append("style", videoStyle);

    try {
      setStatus("processing");
      
      // Sending to our local backend
      const response = await fetch("http://localhost:3000/api/generate-video", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Server processing failed");
      }

      const data = await response.json();
      setDownloadUrl(data.url); // The backend returns a URL to the generated file
      setStatus("complete");
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setErrorMessage(
        err.message === "Failed to fetch" 
          ? "Cannot connect to backend server. Ensure 'node server.js' is running locally on port 3000." 
          : err.message
      );
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex items-center space-x-3 border-b border-slate-700 pb-6">
          <div className="bg-indigo-600 p-3 rounded-xl shadow-lg shadow-indigo-900/20">
            <Wand2 className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
              AutoVideo Gen
            </h1>
            <p className="text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4" />
              Powered by Server-Side FFmpeg
            </p>
          </div>
        </header>

        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Left Column: Inputs */}
          <div className="space-y-6 bg-slate-800/50 p-6 rounded-2xl border border-slate-700 backdrop-blur-sm">
            <h2 className="text-xl font-semibold text-slate-200">Create New Video</h2>
            
            {/* Audio Upload */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">1. Upload Audio Track</label>
              <div className="relative group">
                <input 
                  type="file" 
                  accept="audio/mp3,audio/wav"
                  onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center transition-colors ${audioFile ? 'border-green-500/50 bg-green-500/5' : 'border-slate-600 hover:border-slate-500 bg-slate-900'}`}>
                  {audioFile ? (
                    <>
                      <Music className="w-10 h-10 text-green-400 mb-3" />
                      <span className="text-green-400 font-medium truncate max-w-full text-center">{audioFile.name}</span>
                      <span className="text-slate-500 text-xs mt-1">{(audioFile.size / 1024 / 1024).toFixed(2)} MB</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-10 h-10 text-slate-400 mb-3 group-hover:scale-110 transition-transform" />
                      <span className="text-slate-400 font-medium">Click to upload MP3 or WAV</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Style Selector */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">2. Select Visual Style</label>
              <select 
                value={videoStyle}
                onChange={(e) => setVideoStyle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="cinematic">Cinematic (Drone, Slow-mo)</option>
                <option value="nature">Nature (Forests, Oceans)</option>
                <option value="urban">Urban (City Nights, Traffic)</option>
                <option value="motivational">Motivational (Fitness, Work)</option>
                <option value="tech">Technology & Future</option>
              </select>
            </div>

            {/* Submit Button */}
            <button 
              onClick={handleGenerate}
              disabled={status === "uploading" || status === "processing"}
              className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center space-x-2 transition-all transform active:scale-95 ${
                status === "idle" || status === "complete" || status === "error"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white" 
                  : "bg-slate-700 text-slate-400 cursor-not-allowed"
              }`}
            >
               {status === "idle" || status === "complete" || status === "error" ? (
                 <>
                   <Clapperboard className="w-5 h-5" />
                   <span>Generate Video</span>
                 </>
               ) : (
                 <>
                   <Loader2 className="w-5 h-5 animate-spin" />
                   <span>{status === "uploading" ? "Uploading Audio..." : "Processing on Server..."}</span>
                 </>
               )}
            </button>
            
            {/* Error Message */}
            {status === "error" && (
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg flex items-start space-x-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-red-300 font-medium text-sm">Generation Failed</h4>
                  <p className="text-red-200 text-sm mt-1">{errorMessage}</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Output */}
          <div className="flex flex-col space-y-6">
            <div className="bg-black rounded-2xl aspect-video overflow-hidden border border-slate-800 shadow-2xl relative flex items-center justify-center group">
              {downloadUrl ? (
                <video 
                  src={downloadUrl} 
                  controls 
                  className="w-full h-full object-contain" 
                  autoPlay
                />
              ) : (
                <div className="text-center p-6 space-y-4">
                   <div className="w-24 h-24 bg-slate-900 rounded-full mx-auto flex items-center justify-center relative">
                     {status === "processing" ? (
                        <div className="absolute inset-0 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                     ) : null}
                     <VideoIcon className={`w-10 h-10 ${status === "processing" ? "text-indigo-400" : "text-slate-600"}`} />
                   </div>
                   <div className="space-y-1">
                     <p className="text-slate-300 font-medium">
                       {status === "processing" ? "Generating Video..." : "Ready to Create"}
                     </p>
                     <p className="text-slate-500 text-sm">
                       {status === "processing" 
                         ? "The backend is searching Pexels and stitching video clips." 
                         : "Upload audio to start the magic."}
                     </p>
                   </div>
                </div>
              )}
            </div>

            {downloadUrl && (
              <div className="bg-green-900/20 border border-green-500/30 p-4 rounded-xl flex items-center justify-between animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-500/20 p-2 rounded-lg">
                    <Download className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-green-200 font-medium">Video Ready!</p>
                    <p className="text-green-400/60 text-xs">Generated successfully</p>
                  </div>
                </div>
                <a 
                  href={downloadUrl} 
                  download 
                  className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  Download
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);

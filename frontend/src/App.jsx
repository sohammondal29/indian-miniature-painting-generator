import { useState, useCallback, useRef } from 'react';
import Header from './components/Header';
import PromptEditor from './components/PromptEditor';
import StyleSelector from './components/StyleSelector';
import AdvancedSettings from './components/AdvancedSettings';
import ResolutionSelector from './components/ResolutionSelector';
import GenerateButton from './components/GenerateButton';
import ImagePreview from './components/ImagePreview';
import Gallery from './components/Gallery';
import { generateImage } from './services/imageGeneration';

const DEFAULT_PROMPT = `Mughal miniature painting depicting a graceful Mughal noblewoman in richly embroidered traditional Mughal attire, standing beneath an ornate pavilion during a monsoon downpour, patiently waiting for someone. A majestic peacock stands nearby on a lush garden path, its feathers glistening with raindrops and tail partially fanned. Rain falls across a lush Mughal garden filled with flowering plants, cypress trees, marble architecture, and delicate puddles reflecting the scene. Intricate gold detailing, fine brushwork, jewel-toned garments, traditional Mughal miniature style, opaque watercolor and gold on paper, highly detailed, elegant courtly atmosphere.`;

let nextId = 1;
const PAPER_LINK = "https://drive.google.com/file/d/1Wt8YXoVCGpWTTsxnwt71g-ObIoLMA1WC/view?usp=drive_link";
export default function App() {
  const [section, setSection] = useState('create');

  // --- Prompt / generation controls (for the NEXT generation) ---
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [style, setStyle] = useState('mughal');
  const [steps, setSteps] = useState(25);
  const [guidance, setGuidance] = useState(3.5);
  const [loraScale, setLoraScale] = useState(1.0);
  const [width, setWidth] = useState(768);
  const [height, setHeight] = useState(768);

  // --- Generation status ---
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [errorMsg, setErrorMsg] = useState('');
  const [promptError, setPromptError] = useState('');

  // --- History (never cleared, only appended) ---
  const [generationHistory, setGenerationHistory] = useState([]);

  // --- The generation currently being viewed in the main preview ---
  // null → no generation yet; otherwise a history item object
  const [selectedGeneration, setSelectedGeneration] = useState(null);

  // Track all URLs we own so we can revoke them only when removing from history
  const ownedUrlsRef = useRef(new Set());

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      setPromptError('Please describe the painting you want to create.');
      return;
    }
    setPromptError('');
    setStatus('loading');
    setErrorMsg('');

    // Capture parameters at time of generation
    const genPrompt = prompt.trim();
    const genStyle = style;
    const genSteps = steps;
    const genGuidance = guidance;
    const genWidth = width;
    const genHeight = height;
    const genLoraScale = loraScale;

    try {
      const imageUrl = await generateImage({
        prompt: genPrompt,
        style: genStyle,
        steps: genSteps,
        guidance: genGuidance,
        width: genWidth,
        height: genHeight,
        lora_scale: genLoraScale,
      });

      // Track the URL so we know it belongs to us
      ownedUrlsRef.current.add(imageUrl);

      const newItem = {
        id: nextId++,
        imageUrl,
        prompt: genPrompt,
        style: genStyle,
        steps: genSteps,
        guidance: genGuidance,
        width: genWidth,
        height: genHeight,
        loraScale: genLoraScale,
        createdAt: Date.now(),
      };

      // Prepend new item — never overwrite existing history
      setGenerationHistory((prev) => [newItem, ...prev]);

      // Make the new image the selected (currently viewed) one
      setSelectedGeneration(newItem);
      setStatus('done');
    } catch (err) {
      setErrorMsg(err.message);
      setStatus('error');
    }
  }, [prompt, style, steps, guidance, width, height, loraScale]);

  // Called when user clicks a card in the gallery — just switch view, no API call
  const handleSelectFromHistory = useCallback((item) => {
    setSelectedGeneration(item);
    // If we were in error/idle state, show done so the preview shows the image
    setStatus('done');
  }, []);

  // Remove an item from history and revoke its URL to free memory
  const handleRemoveFromHistory = useCallback((id) => {
    setGenerationHistory((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item && ownedUrlsRef.current.has(item.imageUrl)) {
        URL.revokeObjectURL(item.imageUrl);
        ownedUrlsRef.current.delete(item.imageUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
    // If the removed item was selected, clear selection
    setSelectedGeneration((sel) => (sel?.id === id ? null : sel));
  }, []);

  const handleDownload = useCallback(() => {
    if (!selectedGeneration?.imageUrl) return;
    const a = document.createElement('a');
    a.href = selectedGeneration.imageUrl;
    a.download = `chitra-${selectedGeneration.style}-${selectedGeneration.id}.png`;
    a.click();
  }, [selectedGeneration]);

  const handleFullscreen = useCallback(() => {
    if (!selectedGeneration?.imageUrl) return;
    window.open(selectedGeneration.imageUrl, '_blank');
  }, [selectedGeneration]);

  const handleReset = useCallback(() => {
    // "Generate Again" — just go back to idle so user can adjust + generate
    setStatus('idle');
  }, []);

  const isLoading = status === 'loading';

  // Derive the current image URL and meta for ImagePreview from selectedGeneration
  const currentImageUrl = selectedGeneration?.imageUrl ?? null;
  const currentMeta = selectedGeneration
    ? {
        style: selectedGeneration.style,
        width: selectedGeneration.width,
        height: selectedGeneration.height,
        steps: selectedGeneration.steps,
        guidance: selectedGeneration.guidance,
        loraScale: selectedGeneration.loraScale,
        prompt: selectedGeneration.prompt,
        createdAt: selectedGeneration.createdAt,
      }
    : null;

  return (
    <>
      <Header activeSection={section} onNavigate={setSection} />

      {section === 'create' && (
        <>
          {/* Hero */}
          <section className="hero">
            <h1>Create Indian Miniature Art</h1>
            <p>Transform your imagination into richly detailed Kangra and Mughal miniature paintings.</p>
            <div className="ornamental-divider">
              <div className="line" />
              <div className="diamond" />
              <div className="line" />
            </div>
          </section>

          {/* Workspace */}
          <div className="workspace">
            <div className="controls-panel">
              <div className="panel-card">
                <h2 className="panel-title">Create your painting</h2>
                <PromptEditor prompt={prompt} setPrompt={setPrompt} error={promptError} />
              </div>

              <div className="panel-card">
                <StyleSelector style={style} setStyle={setStyle} />
              </div>

              <div className="panel-card">
                <AdvancedSettings
                  steps={steps} setSteps={setSteps}
                  guidance={guidance} setGuidance={setGuidance}
                  loraScale={loraScale} setLoraScale={setLoraScale}
                />
              </div>

              <div className="panel-card">
                <ResolutionSelector width={width} height={height} setWidth={setWidth} setHeight={setHeight} />
              </div>

              <GenerateButton loading={isLoading} onClick={handleGenerate} />
            </div>

            <div className="preview-panel">
              <ImagePreview
                status={status}
                imageUrl={currentImageUrl}
                error={errorMsg}
                meta={currentMeta}
                onDownload={handleDownload}
                onReset={handleReset}
                onFullscreen={handleFullscreen}
              />
            </div>
          </div>

          {/* Recent Paintings — always rendered below workspace, persists across generates */}
          <Gallery
            paintings={generationHistory}
            selectedId={selectedGeneration?.id ?? null}
            onSelect={handleSelectFromHistory}
            onRemove={handleRemoveFromHistory}
          />
        </>
      )}

      {section === 'gallery' && (
        <div style={{ paddingTop: 40 }}>
          {generationHistory.length ? (
            <Gallery
              paintings={generationHistory}
              selectedId={selectedGeneration?.id ?? null}
              onSelect={(item) => {
                handleSelectFromHistory(item);
                setSection('create');
              }}
              onRemove={handleRemoveFromHistory}
            />
          ) : (
            <div className="hero">
              <h1>Gallery</h1>
              <p>Your generated paintings will appear here. Create your first painting to get started.</p>
            </div>
          )}
        </div>
      )}
{section === 'resources' && (
  <section className="resources-section" id="resources">

    {/* Resources Header */}
    <div className="resources-header">
      <h1>Resources</h1>
      <p>
        Explore the datasets used for developing and training
        the Indian Miniature Painting Generator.
      </p>
    </div>

    {/* =========================
        DATASET SECTION
        ========================= */}

    <div className="resources-subsection">
      <h2>Dataset</h2>
      <p>
        Access the curated collections of Indian miniature paintings
        and associated resources.
      </p>
    </div>

    <div className="dataset-grid">

      {/* Kangra Dataset */}
      <div className="dataset-card">
        <div className="dataset-card-content">
          <h3>Kangra Miniature Paintings</h3>

          <p>
            A curated collection of high-quality Kangra miniature
            paintings with unnecessary borders removed.
          </p>

          <div className="dataset-count">
            <strong>300+</strong>
            <span>Paintings</span>
          </div>

          <a
            href="https://drive.google.com/drive/folders/1-pSuH-dF6UNfgSzvSwoWf1gkencivM04?usp=sharing"
            target="_blank"
            rel="noopener noreferrer"
            className="dataset-link"
          >
            Open Dataset →
          </a>
        </div>
      </div>

      {/* Ragamala Dataset */}
      <div className="dataset-card">
        <div className="dataset-card-content">
          <h3>Ragamala Miniature Paintings</h3>

          <p>
            A collection of Ragamala paintings from different
            Pahari schools, prepared for research and model training.
          </p>

          <div className="dataset-count">
            <strong>40+</strong>
            <span>Paintings</span>
          </div>

          <a
            href="https://drive.google.com/drive/folders/1BuUJI5i_xTsipJh5x6uqR3Qh85uTCf12"
            target="_blank"
            rel="noopener noreferrer"
            className="dataset-link"
          >
            Open Dataset →
          </a>
        </div>
      </div>

      {/* Mughal Dataset */}
      <div className="dataset-card">
        <div className="dataset-card-content">
          <h3>Mughal Miniature Paintings</h3>

          <p>
            A collection of Mughal miniature paintings, crops,
            Ragamala paintings and fine-tuning annotations.
          </p>

          <div className="dataset-count">
            <strong>450+</strong>
            <span>Metadata</span>
          </div>

          <a
            href="https://drive.google.com/drive/folders/1FA1C4KFiZeWXwwk_Z7ESb4JlkslVKoG6"
            target="_blank"
            rel="noopener noreferrer"
            className="dataset-link"
          >
            Open Dataset →
          </a>
        </div>
      </div>

    </div>

    {/* =========================
        DRAFT PAPER SECTION
        ========================= */}

    <div className="paper-section">

      <div className="resources-subsection">
        <h2>Research Paper</h2>
        <p>
          Read the research paper exploring the use of generative AI
          for the digital recreation and study of Mughal and Kangra
          miniature painting traditions.
        </p>
      </div>

      <div className="paper-card">

        <div className="paper-content">

          <span className="paper-label">
            RESEARCH PAPER
          </span>

          <h2>
            Cultural Lenses and Computational Canvases:
            Rearticulating Mughal and Kangra Miniature
            Paintings through Artificial Intelligence
          </h2>

          <p>
            This study explores the generation of Mughal and Kangra
            miniature paintings using diffusion-based generative AI.
            It investigates how style-specific fine-tuning and
            structured textual prompts can preserve and reproduce
            the distinctive visual characteristics of these two
            Indian miniature painting traditions.
          </p>

          <p>
            The work uses FLUX.1-dev with LoRA-based fine-tuning and
            evaluates generated paintings through quantitative metrics
            and visual comparison with historical artworks.
          </p>

          <div className="paper-meta">
            <span>AI &amp; Cultural Heritage</span>
            <span>•</span>
            <span>Generative Image Synthesis</span>
            <span>•</span>
            <span>LoRA Fine-Tuning</span>
          </div>

          <a
            href={PAPER_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="paper-link"
          >
            Read Research Paper →
          </a>

        </div>

      </div>

    </div>

  </section>
)}

{section === 'timeline' && (
  <section className="timeline-section" id="timeline">

    <div className="timeline-header">
      <h1>Project Timeline</h1>
      <p>
        From cultural research and dataset curation to model
        experimentation, image generation, and analysis.
      </p>
    </div>

    <div className="timeline">

      {/* January 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          Jan 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Literature Review &amp; Problem Identification
            </h2>
          </div>

          <p>
            Studied Mughal and Kangra miniature painting traditions,
            their historical context, visual characteristics, and
            preservation challenges.
          </p>
        </div>
      </div>


      {/* February 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          Feb 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Dataset Collection &amp; Curation
            </h2>
          </div>

          <p>
            Collected and curated miniature painting images,
            organized them by artistic school, and filtered
            unsuitable or low-quality samples.
          </p>
        </div>
      </div>


      {/* March 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          Mar 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Captioning &amp; Preprocessing
            </h2>
          </div>

          <p>
            Preprocessed the images and created structured captions
            using a 12-attribute captioning schema covering key
            visual and artistic elements of each painting.
          </p>
        </div>
      </div>


      {/* April 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          Apr 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Model Experimentation &amp; LoRA Fine-tuning
            </h2>
          </div>

          <p>
            Experimented with Stable Diffusion 1.5, SDXL, and
            FLUX.1-dev, and applied LoRA fine-tuning to learn the
            distinctive characteristics of miniature painting styles.
          </p>
        </div>
      </div>


      {/* May 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          May 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Image Generation &amp; Evaluation
            </h2>
          </div>

          <p>
            Generated artworks using the fine-tuned models and
            evaluated their visual and stylistic similarity using
            quantitative and qualitative methods.
          </p>
        </div>
      </div>


      {/* June 2026 */}
      <div className="timeline-item">
        <div className="timeline-date">
          Jun 2026
        </div>

        <div className="timeline-dot"></div>

        <div className="timeline-content">
          <div className="timeline-title">

            <h2>
              Analysis &amp; Documentation
            </h2>
          </div>

          <p>
            Analyzed the generated results for stylistic consistency
            and cultural characteristics, and documented the findings,
            limitations, and future directions.
          </p>
        </div>
      </div>

    </div>

  </section>
)}

      {section === 'about' && (
        <section className="about-section" id="about">

          <div className="about-content">

            <h2>About Chitra</h2>

            <p>
              <strong>Chitra</strong> (चित्र, meaning “painting” in Sanskrit)
              is a digital atelier that merges the rich heritage of Indian
              miniature painting traditions with modern generative AI.
            </p>

            <p>
              Our studio explores two iconic painting traditions:
              <strong> Mughal</strong> miniatures, known for their refined
              imperial elegance and intricate court scenes, and
              <strong> Kangra</strong> miniatures, celebrated for their
              lyrical romanticism and naturalistic beauty rooted in the
              Pahari hills.
            </p>

            <p>
              Through curated datasets, structured artistic descriptions,
              diffusion models, and style-specific fine-tuning, Chitra
              explores how computational methods can help reinterpret and
              preserve the visual language of Indian miniature painting.
            </p>

          </div>


          {/* =========================
              RESEARCH & DEVELOPMENT TEAM
              ========================= */}

          <div className="team-section">

            <div className="team-header">
              <span className="team-eyebrow">
                THE PEOPLE BEHIND CHITRA
              </span>

              <h2>Research &amp; Development Team</h2>

              <p>
                Researchers and contributors working across cultural research,
                artificial intelligence, dataset development, and computational
                art.
              </p>
            </div>


            <div className="team-grid">

              {/* Priyadarshi */}
              <div className="team-card">
                <span className="team-number">01</span>

                <div className="team-info">
                  <h3>Priyadarshi Patnaik</h3>
                  <span className="team-role">
                    Supervisor
                  </span>
                </div>
              </div>


              {/* Ankit */}
              <div className="team-card">
                <span className="team-number">02</span>

                <div className="team-info">
                  <h3>Ankit Kumar</h3>
                  <span className="team-role">
                    Research &amp; AI
                  </span>
                </div>
              </div>


              {/* Pratik */}
              <div className="team-card">
                <span className="team-number">03</span>

                <div className="team-info">
                  <h3>Pratik Shinde</h3>
                  <span className="team-role">
                    Research &amp; Development
                  </span>
                </div>
              </div>


              {/* Abhilash */}
              <div className="team-card">
                <span className="team-number">04</span>

                <div className="team-info">
                  <h3>Abhilash A B</h3>
                  <span className="team-role">
                    Research &amp; Development
                  </span>
                </div>
              </div>


              {/* Soham */}
              <div className="team-card">
                <span className="team-number">05</span>

                <div className="team-info">
                  <h3>Soham Mondal</h3>
                  <span className="team-role">
                    Research &amp; Development
                  </span>
                </div>
              </div>

            </div>

          </div>

        </section>
      )}

      <footer className="footer">
        © {new Date().getFullYear()} Chitra · Indian Miniature Painting Studio
      </footer>
    </>
  );
}

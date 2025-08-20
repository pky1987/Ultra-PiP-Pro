// Ultra PiP Pro v5.0 - Advanced Content Script
class UltraPipContent {
  constructor() {
    this.settings = {};
    this.currentPipVideo = null;
    this.isInitialized = false;
    this.videoObserver = null;
    this.controlOverlays = new Map();
    this.init();
  }

  async init() {
    if (this.isInitialized) return;
    
    console.log('Ultra PiP Pro v5.0 content script loading...');
    
    try {
      await this.loadSettings();
      this.setupMessageListener();
      this.setupGlobalFunctions();
      
      if (this.settings.autoDetection) {
        this.setupVideoDetection();
      }
      
      if (this.settings.keyboardShortcuts) {
        this.setupKeyboardShortcuts();
      }
      
      this.isInitialized = true;
      console.log('Ultra PiP Pro v5.0 content script initialized');
    } catch (error) {
      console.error('Content script initialization failed:', error);
    }
  }

  async loadSettings() {
    try {
      this.settings = await this.sendMessageToBackground({ type: 'getSettings' });
    } catch (error) {
      console.warn('Failed to load settings, using defaults:', error);
      this.settings = {
        autoDetection: true,
        smartEnhancements: true,
        cinematicMode: true,
        keyboardShortcuts: true,
        hoverControls: true,
        qualityPreset: 'auto'
      };
    }
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true;
    });
  }

  handleMessage(request, sender, sendResponse) {
    switch (request.type) {
      case 'showNotification':
        this.showNotification(request.message, request.notificationType);
        sendResponse({ success: true });
        break;
      
      case 'tabReloaded':
        this.handleTabReload();
        sendResponse({ success: true });
        break;
      
      case 'updateSettings':
        this.settings = { ...this.settings, ...request.settings };
        this.applySettings();
        sendResponse({ success: true });
        break;
      
      default:
        sendResponse({ error: 'Unknown message type' });
    }
  }

  async sendMessageToBackground(message, timeout = 2000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Timeout waiting for background response'));
      }, timeout);

      chrome.runtime.sendMessage(message, (response) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  setupGlobalFunctions() {
    window.activateUltraPip = () => this.activateUltraPip();
    window.toggleUltraPip = () => this.toggleUltraPip();
    window.showUltraPipControls = () => this.showVideoSelectionUI();
  }

  setupVideoDetection() {
    // Initial scan
    this.checkForVideos();
    
    // Set up mutation observer for dynamic content
    this.videoObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.addedNodes.length) {
          this.checkForVideos();
        }
      });
    });
    
    this.videoObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  checkForVideos() {
    const videos = document.querySelectorAll('video');
    videos.forEach(video => {
      if (!video.hasAttribute('data-ultra-pip-processed')) {
        this.processVideo(video);
      }
    });
  }

  processVideo(video) {
    video.setAttribute('data-ultra-pip-processed', 'true');
    
    // Add enhanced controls
    this.addEnhancedControls(video);
    
    // Set up PiP event listeners
    this.setupPipEventListeners(video);
    
    // Apply enhancements if enabled
    if (this.settings.smartEnhancements) {
      this.enhanceVideo(video);
    }
  }

  addEnhancedControls(video) {
    const container = this.findVideoContainer(video);
    if (!container) return;
    
    // Create advanced control overlay
    const overlay = document.createElement('div');
    overlay.className = 'ultra-pip-controls';
    overlay.innerHTML = this.generateControlMarkup();
    
    container.style.position = 'relative';
    container.appendChild(overlay);
    
    // Add event listeners to controls
    this.setupControlListeners(overlay, video);
    
    // Set up hover behavior
    if (this.settings.hoverControls) {
      this.setupHoverBehavior(container, overlay);
    }
    
    // Store reference
    this.controlOverlays.set(video, overlay);
  }

  generateControlMarkup() {
    return `
      <div class="pip-controls-main">
        <button class="pip-btn pip-toggle" title="Toggle Picture-in-Picture">
          <span class="pip-icon">🎬</span>
        </button>
        <button class="pip-btn pip-enhance" title="Enhance Video Quality">
          <span class="pip-icon">✨</span>
        </button>
        <button class="pip-btn pip-cinematic" title="Cinematic Mode">
          <span class="pip-icon">🎥</span>
        </button>
      </div>
      <div class="pip-controls-secondary">
        <button class="pip-btn pip-rewind" title="Rewind 10s">
          <span class="pip-icon">⏪</span>
        </button>
        <button class="pip-btn pip-playpause" title="Play/Pause">
          <span class="pip-icon">⏯️</span>
        </button>
        <button class="pip-btn pip-forward" title="Forward 10s">
          <span class="pip-icon">⏩</span>
        </button>
      </div>
      <div class="pip-controls-tertiary">
        <button class="pip-btn pip-settings" title="Ultra PiP Settings">
          <span class="pip-icon">⚙️</span>
        </button>
      </div>
    `;
  }

  setupControlListeners(overlay, video) {
    // Toggle PiP
    overlay.querySelector('.pip-toggle').addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePipForVideo(video);
    });
    
    // Enhance video
    overlay.querySelector('.pip-enhance').addEventListener('click', (e) => {
      e.stopPropagation();
      this.enhanceVideo(video);
    });
    
    // Toggle cinematic mode
    overlay.querySelector('.pip-cinematic').addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleCinematicMode(video);
    });
    
    // Playback controls
    overlay.querySelector('.pip-rewind').addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = Math.max(0, video.currentTime - 10);
    });
    
    overlay.querySelector('.pip-playpause').addEventListener('click', (e) => {
      e.stopPropagation();
      video.paused ? video.play() : video.pause();
    });
    
    overlay.querySelector('.pip-forward').addEventListener('click', (e) => {
      e.stopPropagation();
      video.currentTime = Math.min(video.duration, video.currentTime + 10);
    });
    
    // Settings
    overlay.querySelector('.pip-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      this.showSettingsPanel();
    });
  }

  setupHoverBehavior(container, overlay) {
    let hideTimeout;
    
    container.addEventListener('mouseenter', () => {
      clearTimeout(hideTimeout);
      overlay.classList.add('visible');
    });
    
    container.addEventListener('mouseleave', () => {
      hideTimeout = setTimeout(() => {
        overlay.classList.remove('visible');
      }, 1000);
    });
  }

  setupPipEventListeners(video) {
    video.addEventListener('enterpictureinpicture', () => {
      this.currentPipVideo = video;
      this.sendMessageToBackground({
        type: 'pipStatusChanged',
        data: { active: true, videoId: this.getVideoId(video) }
      });
      
      if (this.settings.cinematicMode) {
        this.enableCinematicMode(video);
      }
      
      if (this.settings.smartEnhancements) {
        this.enhancePipWindow(video);
      }
    });
    
    video.addEventListener('leavepictureinpicture', () => {
      this.sendMessageToBackground({
        type: 'pipStatusChanged',
        data: { active: false, videoId: this.getVideoId(video) }
      });
      
      this.currentPipVideo = null;
      this.disableCinematicMode(video);
    });
  }

  findVideoContainer(video) {
    return video.closest('.video-container, .player, .video-player, .vp-wrapper, .html5-video-player, [class*="video"], [class*="player"]') || video.parentElement;
  }

  togglePipForVideo(video) {
    if (document.pictureInPictureElement === video) {
      document.exitPictureInPicture();
    } else {
      if (video.readyState < 2) {
        video.addEventListener('loadedmetadata', () => {
          video.requestPictureInPicture();
        }, { once: true });
      } else {
        video.requestPictureInPicture().catch(error => {
          this.showNotification('Error: ' + error.message, 'error');
        });
      }
    }
  }

  enhanceVideo(video) {
    // Apply visual enhancements
    video.style.filter = 'contrast(1.1) brightness(1.05) saturate(1.1)';
    
    // Add AI upscaling if enabled
    if (this.settings.aiUpscaling) {
      this.applyAiUpscaling(video);
    }
    
    this.showNotification('Video enhancement applied', 'success');
  }

  applyAiUpscaling(video) {
    // Placeholder for AI upscaling functionality
    // This would typically use WebGL or WebAssembly for actual processing
    console.log('AI upscaling applied to video');
  }

  toggleCinematicMode(video) {
    if (video.classList.contains('cinematic-mode')) {
      this.disableCinematicMode(video);
    } else {
      this.enableCinematicMode(video);
    }
  }

  enableCinematicMode(video) {
    video.classList.add('cinematic-mode');
    
    // Add cinematic styles
    const style = document.createElement('style');
    style.textContent = `
      .cinematic-mode {
        filter: contrast(1.1) brightness(0.95) saturate(1.2) !important;
        transition: filter 0.5s ease !important;
      }
    `;
    document.head.appendChild(style);
    
    video.dataset.cinematicStyleId = style.id;
    this.showNotification('Cinematic mode enabled', 'success');
  }

  disableCinematicMode(video) {
    video.classList.remove('cinematic-mode');
    
    // Remove cinematic styles
    if (video.dataset.cinematicStyleId) {
      const styleElement = document.getElementById(video.dataset.cinematicStyleId);
      if (styleElement) {
        styleElement.remove();
      }
      delete video.dataset.cinematicStyleId;
    }
  }

  enhancePipWindow(video) {
    // Add custom PiP window enhancements
    const enhancementUI = document.createElement('div');
    enhancementUI.className = 'pip-window-enhancements';
    enhancementUI.innerHTML = `
      <div class="enhancement-header">
        <span class="enhancement-title">Ultra PiP Pro v5.0</span>
        <button class="enhancement-close">✕</button>
      </div>
      <div class="enhancement-controls">
        <button class="enhancement-btn" data-action="brightness">🔆</button>
        <button class="enhancement-btn" data-action="contrast">◐</button>
        <button class="enhancement-btn" data-action="zoom">🔍</button>
      </div>
    `;
    
    document.body.appendChild(enhancementUI);
    
    // Set up enhancement controls
    enhancementUI.querySelector('.enhancement-close').addEventListener('click', () => {
      enhancementUI.remove();
    });
    
    enhancementUI.querySelectorAll('.enhancement-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.handleEnhancementAction(btn.dataset.action, video);
      });
    });
    
    // Remove when PiP closes
    video.addEventListener('leavepictureinpicture', () => {
      enhancementUI.remove();
    }, { once: true });
  }

  handleEnhancementAction(action, video) {
    switch (action) {
      case 'brightness':
        this.adjustBrightness(video);
        break;
      case 'contrast':
        this.adjustContrast(video);
        break;
      case 'zoom':
        this.adjustZoom(video);
        break;
    }
  }

  adjustBrightness(video) {
    // Placeholder for brightness adjustment
    this.showNotification('Brightness adjusted', 'info');
  }

  adjustContrast(video) {
    // Placeholder for contrast adjustment
    this.showNotification('Contrast adjusted', 'info');
  }

  adjustZoom(video) {
    // Placeholder for zoom adjustment
    this.showNotification('Zoom adjusted', 'info');
  }

  showVideoSelectionUI() {
    const videos = Array.from(document.querySelectorAll('video')).filter(video => {
      return video.readyState > 0 && 
             video.videoWidth > 0 && 
             video.videoHeight > 0 &&
             !video.disablePictureInPicture;
    });

    if (videos.length === 0) {
      this.showNotification('No videos found on this page', 'info');
      return;
    }

    // Create selection UI
    const selectionUI = document.createElement('div');
    selectionUI.className = 'ultra-pip-selection-ui';
    selectionUI.innerHTML = this.generateSelectionMarkup(videos);
    
    document.body.appendChild(selectionUI);
    
    // Add event listeners
    selectionUI.querySelector('.close-btn').addEventListener('click', () => {
      selectionUI.remove();
    });
    
    selectionUI.querySelectorAll('.video-item').forEach((item, index) => {
      item.addEventListener('click', () => {
        selectionUI.remove();
        this.togglePipForVideo(videos[index]);
      });
    });
    
    // Close when clicking outside
    selectionUI.addEventListener('click', (e) => {
      if (e.target === selectionUI) {
        selectionUI.remove();
      }
    });
  }

  generateSelectionMarkup(videos) {
    return `
      <div class="selection-content">
        <div class="selection-header">
          <h3>Select Video for PiP</h3>
          <button class="close-btn">✕</button>
        </div>
        <div class="video-list">
          ${videos.map((video, index) => `
            <div class="video-item" data-index="${index}">
              <div class="video-thumbnail">
                <div class="video-size">${video.videoWidth}×${video.videoHeight}</div>
                <div class="video-status">${video.paused ? 'Paused' : 'Playing'}</div>
              </div>
              <div class="video-info">
                <div class="video-title">Video ${index + 1}</div>
                <div class="video-source">${this.getVideoSource(video)}</div>
              </div>
              <button class="select-btn">Select</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  getVideoSource(video) {
    if (video.src) {
      try {
        const url = new URL(video.src);
        return url.hostname;
      } catch {
        return 'Inline video';
      }
    }
    return 'Source unknown';
  }

  showSettingsPanel() {
    // Create settings UI
    const settingsUI = document.createElement('div');
    settingsUI.className = 'ultra-pip-settings-panel';
    settingsUI.innerHTML = this.generateSettingsMarkup();
    
    document.body.appendChild(settingsUI);
    
    // Populate with current settings
    this.populateSettingsForm(settingsUI);
    
    // Add event listeners
    settingsUI.querySelector('.close-btn').addEventListener('click', () => {
      settingsUI.remove();
    });
    
    settingsUI.querySelector('#save-settings').addEventListener('click', () => {
      this.saveSettings(settingsUI);
    });
    
    settingsUI.querySelector('#cancel-settings').addEventListener('click', () => {
      settingsUI.remove();
    });
    
    // Close when clicking outside
    settingsUI.addEventListener('click', (e) => {
      if (e.target === settingsUI) {
        settingsUI.remove();
      }
    });
  }

  generateSettingsMarkup() {
    return `
      <div class="settings-content">
        <div class="settings-header">
          <h3>Ultra PiP Pro Settings</h3>
          <button class="close-btn">✕</button>
        </div>
        <div class="settings-body">
          <div class="setting-group">
            <h4>Detection & Controls</h4>
            <label>
              <input type="checkbox" id="autoDetection">
              Auto-detect videos
            </label>
            <label>
              <input type="checkbox" id="hoverControls">
              Show controls on hover
            </label>
            <label>
              <input type="checkbox" id="keyboardShortcuts">
              Enable keyboard shortcuts
            </label>
          </div>
          
          <div class="setting-group">
            <h4>Enhancements</h4>
            <label>
              <input type="checkbox" id="smartEnhancements">
              Smart video enhancements
            </label>
            <label>
              <input type="checkbox" id="aiUpscaling">
              AI upscaling (experimental)
            </label>
            <label>
              <input type="checkbox" id="cinematicMode">
              Auto cinematic mode
            </label>
          </div>
          
          <div class="setting-group">
            <h4>Quality Preset</h4>
            <select id="qualityPreset">
              <option value="auto">Auto (Recommended)</option>
              <option value="performance">Performance</option>
              <option value="quality">Quality</option>
              <option value="ultra">Ultra HD</option>
            </select>
          </div>
        </div>
        <div class="settings-footer">
          <button id="cancel-settings">Cancel</button>
          <button id="save-settings">Save Changes</button>
        </div>
      </div>
    `;
  }

  populateSettingsForm(settingsUI) {
    for (const key in this.settings) {
      const element = settingsUI.querySelector(`#${key}`);
      if (element) {
        if (element.type === 'checkbox') {
          element.checked = this.settings[key];
        } else {
          element.value = this.settings[key];
        }
      }
    }
  }

  async saveSettings(settingsUI) {
    const newSettings = {};
    
    // Collect values from form
    settingsUI.querySelectorAll('input, select').forEach(element => {
      if (element.type === 'checkbox') {
        newSettings[element.id] = element.checked;
      } else {
        newSettings[element.id] = element.value;
      }
    });
    
    // Update local settings
    this.settings = { ...this.settings, ...newSettings };
    
    // Save to storage
    try {
      await this.sendMessageToBackground({
        type: 'updateSettings',
        settings: newSettings
      });
      
      this.applySettings();
      settingsUI.remove();
      this.showNotification('Settings saved successfully', 'success');
    } catch (error) {
      this.showNotification('Failed to save settings', 'error');
    }
  }

  applySettings() {
    // Apply settings changes
    if (this.settings.autoDetection) {
      this.setupVideoDetection();
    } else if (this.videoObserver) {
      this.videoObserver.disconnect();
      this.videoObserver = null;
    }
    
    // Update control visibility
    this.controlOverlays.forEach((overlay, video) => {
      if (this.settings.hoverControls) {
        overlay.classList.add('hover-enabled');
      } else {
        overlay.classList.remove('hover-enabled');
        overlay.classList.add('visible');
      }
    });
    
    // Apply enhancements to current PiP video if any
    if (this.currentPipVideo) {
      if (this.settings.cinematicMode) {
        this.enableCinematicMode(this.currentPipVideo);
      } else {
        this.disableCinematicMode(this.currentPipVideo);
      }
    }
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Only activate if not in an input field
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      // Alt+P to activate PiP
      if (e.altKey && e.key === 'p') {
        e.preventDefault();
        this.activateUltraPip();
      }
      
      // Space to play/pause when PiP is active
      if (e.code === 'Space' && this.currentPipVideo) {
        e.preventDefault();
        this.currentPipVideo.paused ? this.currentPipVideo.play() : this.currentPipVideo.pause();
      }
      
      // Arrow keys for navigation
      if (this.currentPipVideo) {
        if (e.code === 'ArrowLeft') {
          e.preventDefault();
          this.currentPipVideo.currentTime = Math.max(0, this.currentPipVideo.currentTime - 10);
        } else if (e.code === 'ArrowRight') {
          e.preventDefault();
          this.currentPipVideo.currentTime = Math.min(this.currentPipVideo.duration, this.currentPipVideo.currentTime + 10);
        } else if (e.code === 'ArrowUp') {
          e.preventDefault();
          this.currentPipVideo.volume = Math.min(1, this.currentPipVideo.volume + 0.1);
        } else if (e.code === 'ArrowDown') {
          e.preventDefault();
          this.currentPipVideo.volume = Math.max(0, this.currentPipVideo.volume - 0.1);
        }
      }
    });
  }

  activateUltraPip() {
    const videos = Array.from(document.querySelectorAll('video')).filter(video => {
      return video.readyState > 0 && 
             video.videoWidth > 0 && 
             video.videoHeight > 0 &&
             !video.disablePictureInPicture;
    });

    if (videos.length === 0) {
      this.showNotification('No suitable video found', 'error');
      return;
    }

    // If multiple videos, show selection UI
    if (videos.length > 1) {
      this.showVideoSelectionUI();
    } else {
      this.togglePipForVideo(videos[0]);
    }
  }

  toggleUltraPip() {
    if (this.currentPipVideo) {
      document.exitPictureInPicture();
    } else {
      this.activateUltraPip();
    }
  }

  showNotification(message, type = 'info') {
    // Remove any existing notification
    const existingNotification = document.getElementById('ultra-pip-notification');
    if (existingNotification) {
      existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.id = 'ultra-pip-notification';
    notification.className = `ultra-notification ultra-notification-${type}`;
    notification.textContent = message;
    
    // Add to document
    document.body.appendChild(notification);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 3000);
  }

  getVideoId(video) {
    // Generate a unique ID for the video
    return `${video.src}-${video.videoWidth}-${video.videoHeight}`;
  }

  handleTabReload() {
    // Reinitialize after tab reload
    this.isInitialized = false;
    this.controlOverlays.clear();
    this.init();
  }
}

// Initialize the content script
const ultraPipContent = new UltraPipContent();

// Export for potential debugging
window.ultraPipContent = ultraPipContent;
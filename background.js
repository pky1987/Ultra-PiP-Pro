// Ultra PiP Pro v5.0 - Fixed Background Service Worker
console.log('Ultra PiP Pro v5.0 background script loading...');

// Check if chrome.action API is available
const hasActionAPI = typeof chrome !== 'undefined' && chrome.action;
const hasBrowserActionAPI = typeof chrome !== 'undefined' && chrome.browserAction;

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Ultra PiP Pro v5.0 installed');
  
  // Set default settings
  chrome.storage.sync.set({
    settings: {
      autoDetection: true,
      smartEnhancements: true,
      cinematicMode: true,
      keyboardShortcuts: true,
      hoverControls: true,
      qualityPreset: 'auto'
    }
  });
});

// Handle extension icon click with compatibility layer
if (hasActionAPI) {
  chrome.action.onClicked.addListener(handleIconClick);
} else if (hasBrowserActionAPI) {
  chrome.browserAction.onClicked.addListener(handleIconClick);
} else {
  console.error('No action API available. This extension requires Chrome 88+ for full functionality.');
}

// Handle keyboard commands
chrome.commands.onCommand.addListener((command) => {
  if (command === 'activate-pip') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        activatePip(tabs[0].id);
      }
    });
  }
});

// Handle icon click
function handleIconClick(tab) {
  activatePip(tab.id);
}

// Activate PiP in the specified tab
function activatePip(tabId) {
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    function: activatePipInPage
  }).catch(error => {
    console.error('Failed to execute PiP script:', error);
  });
}

// Function to be injected into content script
function activatePipInPage() {
  if (typeof window.activateUltraPip === 'function') {
    window.activateUltraPip();
  } else {
    // Fallback implementation
    const videos = Array.from(document.querySelectorAll('video')).filter(video => {
      return video.readyState > 0 && 
             video.videoWidth > 0 && 
             video.videoHeight > 0 &&
             !video.disablePictureInPicture;
    });

    if (videos.length === 0) {
      showNotification('No suitable video found', 'error');
      return;
    }

    // Select the most prominent video
    const selectedVideo = videos.reduce((largest, video) => {
      return (video.videoWidth * video.videoHeight) > (largest.videoWidth * largest.videoHeight) ? video : largest;
    }, videos[0]);

    // Toggle PiP
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture();
    } else {
      selectedVideo.requestPictureInPicture()
        .catch(error => {
          showNotification('Error: ' + error.message, 'error');
        });
    }
  }
}

// Show notification function for content script
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `ultra-notification ultra-notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    border-radius: 8px;
    color: white;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 500;
    z-index: 10000;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    animation: ultraSlideIn 0.3s ease;
    max-width: 300px;
  `;
  
  if (type === 'success') {
    notification.style.background = 'linear-gradient(135deg, #00c853, #00e676)';
  } else if (type === 'error') {
    notification.style.background = 'linear-gradient(135deg, #ff5252, #ff1744)';
  } else {
    notification.style.background = 'linear-gradient(135deg, #448aff, #2979ff)';
  }
  
  document.body.appendChild(notification);
  
  // Auto-remove after 3 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 3000);
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'pipStatusChanged') {
    // Update extension icon based on PiP status
    updateIconAndTitle(request.active, sender.tab.id);
  }
  
  if (request.type === 'getSettings') {
    // Return default settings
    chrome.storage.sync.get('settings', (data) => {
      sendResponse(data.settings || {
        autoDetection: true,
        smartEnhancements: true,
        cinematicMode: true,
        keyboardShortcuts: true,
        hoverControls: true,
        qualityPreset: 'auto'
      });
    });
    return true; // Indicates async response
  }
  
  if (request.type === 'saveSettings') {
    chrome.storage.sync.get('settings', (data) => {
      const currentSettings = data.settings || {};
      const newSettings = { ...currentSettings, ...request.settings };
      chrome.storage.sync.set({ settings: newSettings }, () => {
        sendResponse({ success: true });
      });
    });
    return true;
  }
});

// Update icon and title based on PiP status
function updateIconAndTitle(active, tabId) {
  if (active) {
    // Set active icon if available
    const iconPaths = {
      16: "icons/pip-active.png",
      32: "icons/pip-active.png",
      48: "icons/pip-active.png"
    };
    
    const setIcon = hasActionAPI ? chrome.action.setIcon : 
                   hasBrowserActionAPI ? chrome.browserAction.setIcon : null;
    
    const setTitle = hasActionAPI ? chrome.action.setTitle : 
                    hasBrowserActionAPI ? chrome.browserAction.setTitle : null;
    
    if (setIcon) {
      setIcon({
        path: iconPaths,
        tabId: tabId
      });
    }
    
    if (setTitle) {
      setTitle({
        title: "Ultra PiP Active - Click to exit",
        tabId: tabId
      });
    }
  } else {
    // Set default icon
    const iconPaths = {
      16: "icons/icon16.png",
      32: "icons/icon32.png",
      48: "icons/icon48.png"
    };
    
    const setIcon = hasActionAPI ? chrome.action.setIcon : 
                   hasBrowserActionAPI ? chrome.browserAction.setIcon : null;
    
    const setTitle = hasActionAPI ? chrome.action.setTitle : 
                    hasBrowserActionAPI ? chrome.browserAction.setTitle : null;
    
    if (setIcon) {
      setIcon({
        path: iconPaths,
        tabId: tabId
      });
    }
    
    if (setTitle) {
      setTitle({
        title: "Ultra PiP Pro - Activate Picture-in-Picture",
        tabId: tabId
      });
    }
  }
}

console.log('Ultra PiP Pro v5.0 background script loaded successfully');
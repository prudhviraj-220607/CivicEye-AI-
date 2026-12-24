/* ==========================================================================
   CivicEye AI — Standalone JavaScript Application
   Team UrbanVision
   Honest frontend: No fake complaints, no mock logins, no invented AI outputs.
   ========================================================================== */

(function () {
  'use strict';

  const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const DEFAULT_CENTER = [20.5937, 78.9629];
  const DEFAULT_ZOOM = 5;

  const CATEGORIES = [
    {
      id: 'potholes',
      label: 'Potholes and damaged roads',
      shortLabel: 'Roads & Potholes',
      color: '#DC2626',
      icon: '&#128679;',
      description: 'Deep potholes, cracked asphalt, broken speed breakers, and hazardous road surfaces.',
    },
    {
      id: 'garbage',
      label: 'Garbage overflow',
      shortLabel: 'Garbage Overflow',
      color: '#D97706',
      icon: '&#128465;&#65039;',
      description: 'Overflowing public bins, illegal waste dumping, and uncollected street refuse.',
    },
    {
      id: 'streetlights',
      label: 'Broken streetlights',
      shortLabel: 'Streetlights',
      color: '#EAB308',
      icon: '&#128161;',
      description: 'Non-functional poles, flickering LED fixtures, exposed wiring, and dark junctions.',
    },
    {
      id: 'water_leakage',
      label: 'Water pipeline leakage',
      shortLabel: 'Water Leakage',
      color: '#0284C7',
      icon: '&#128167;',
      description: 'Burst supply pipes, continuous valve leaks, and wasted potable water on streets.',
    },
    {
      id: 'drainage',
      label: 'Drainage problems',
      shortLabel: 'Drainage',
      color: '#7C3AED',
      icon: '&#127754;',
      description: 'Blocked storm drains, waterlogging, open manholes, and sewage overflow risks.',
    },
    {
      id: 'other',
      label: 'Other public infrastructure issues',
      shortLabel: 'Other Issues',
      color: '#475569',
      icon: '&#128295;',
      description: 'Damaged footpaths, fallen signage, broken park benches, or public safety hazards.',
    },
  ];

  const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

  const state = {
    selectedCategory: 'potholes',
    selectedFile: null,
    previewUrl: '',
    latitude: null,
    longitude: null,
    activeMap: null,
    pickerMarker: null,
  };

  const root = document.getElementById('app-root');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const iconOpen = document.getElementById('menu-icon-open');
  const iconClose = document.getElementById('menu-icon-close');

  function showToast(type, title, description) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.setAttribute('role', 'status');
    toast.innerHTML =
      '<div class="toast-title">' + escapeHtml(title) + '</div>' +
      (description ? '<div class="toast-desc">' + escapeHtml(description) + '</div>' : '');
    container.appendChild(toast);
    setTimeout(function () {
      toast.remove();
    }, 4500);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text || '');
    return div.innerHTML;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function destroyMap() {
    if (state.activeMap) {
      state.activeMap.remove();
      state.activeMap = null;
      state.pickerMarker = null;
    }
  }

  function setMobileMenu(open) {
    mobileDrawer.classList.toggle('open', open);
    mobileBtn.setAttribute('aria-expanded', String(open));
    iconOpen.style.display = open ? 'none' : 'block';
    iconClose.style.display = open ? 'block' : 'none';
  }

  mobileBtn.addEventListener('click', function () {
    setMobileMenu(!mobileDrawer.classList.contains('open'));
  });

  function updateActiveNav(path) {
    document.querySelectorAll('.nav-link[data-route]').forEach(function (link) {
      link.classList.toggle('active', link.getAttribute('data-route') === path);
    });
  }

  /* ------------------------------------------------------------------
     Page Templates
     ------------------------------------------------------------------ */

  function renderHome() {
    const categoryCards = CATEGORIES.map(function (c) {
      return (
        '<a href="#/report?category=' + c.id + '" class="category-card">' +
          '<div class="category-icon-box" style="background:' + c.color + '">' + c.icon + '</div>' +
          '<div>' +
            '<h3 style="font-size:1.02rem;margin-bottom:5px">' + escapeHtml(c.label) + '</h3>' +
            '<p style="font-size:0.86rem;color:var(--text-secondary)">' + escapeHtml(c.description) + '</p>' +
          '</div>' +
          '<span style="margin-top:auto;font-size:0.82rem;font-weight:600;color:var(--navy-700)">Report this issue &rarr;</span>' +
        '</a>'
      );
    }).join('');

    root.innerHTML =
      '<div class="fade-up">' +
        '<section class="hero">' +
          '<div class="hero-grid-bg" aria-hidden="true"></div>' +
          '<div class="container hero-inner">' +
            '<div>' +
              '<div class="hero-eyebrow"><span class="hero-pulse"></span>Team UrbanVision &middot; Smart City Platform</div>' +
              '<h1 class="hero-title">See the Problem. <span>Report the Problem.</span> Improve the City.</h1>' +
              '<p class="hero-subtitle">CivicEye AI is the smart civic issue detection and reporting system connecting citizens and municipal departments through AI-assisted photo triage, GPS location tagging, and transparent complaint tracking.</p>' +
              '<div class="hero-actions">' +
                '<a href="#/report" class="btn btn-primary btn-lg">Report a Civic Issue &rarr;</a>' +
                '<a href="#/map" class="btn btn-outline-light btn-lg">Explore Live Map</a>' +
              '</div>' +
              '<div class="hero-meta-row">' +
                '<span>&#10004; 6 Infrastructure Categories</span>' +
                '<span>&#128274; Privacy-Preserving Map</span>' +
                '<span>&#10024; Server-Side Gemini AI</span>' +
              '</div>' +
            '</div>' +
            '<aside class="hero-panel" aria-label="Reporting workflow">' +
              '<div class="hero-panel-header">' +
                '<strong style="color:#fff">Smart Reporting Pipeline</strong>' +
                '<span class="badge badge-green">Live Architecture</span>' +
              '</div>' +
              '<div class="hero-flow-list">' +
                '<div class="hero-flow-item"><div class="hero-flow-icon">&#128247;</div><div><div class="hero-flow-title">1. Citizen Evidence Upload</div><div class="hero-flow-desc">JPEG, PNG, or WebP photos up to 5 MB from camera or gallery.</div></div></div>' +
                '<div class="hero-flow-item"><div class="hero-flow-icon">&#129302;</div><div><div class="hero-flow-title">2. Gemini Severity Estimate</div><div class="hero-flow-desc">Secure Cloud Function classifies issue &amp; estimates Low, Medium, or High severity.</div></div></div>' +
                '<div class="hero-flow-item"><div class="hero-flow-icon">&#128205;</div><div><div class="hero-flow-title">3. GPS + OpenStreetMap Pinning</div><div class="hero-flow-desc">Exact coordinates guide repair crews straight to the affected site.</div></div></div>' +
                '<div class="hero-flow-item"><div class="hero-flow-icon">&#128737;&#65039;</div><div><div class="hero-flow-title">4. Audited Municipal Resolution</div><div class="hero-flow-desc">Authorized admins assign departments, log remarks, and update status history.</div></div></div>' +
              '</div>' +
            '</aside>' +
          '</div>' +
        '</section>' +

        '<section class="home-section">' +
          '<div class="container">' +
            '<div class="section-heading">' +
              '<span class="page-eyebrow">Project Introduction</span>' +
              '<h2>Built for Transparent Urban Governance</h2>' +
              '<p>CivicEye AI replaces slow manual hotlines with structured, photo-verified reporting and clear accountability.</p>' +
            '</div>' +
            '<div class="grid-3">' +
              '<div class="card card-hover"><div class="feature-icon">&#128247;</div><h3 style="margin-bottom:8px">For Citizens</h3><p style="color:var(--text-secondary);font-size:0.92rem">Submit issues from your phone, review AI estimates before confirming, and track progress with a unique complaint ID.</p></div>' +
              '<div class="card card-hover"><div class="feature-icon" style="background:var(--navy-50);color:var(--navy-800)">&#128737;&#65039;</div><h3 style="margin-bottom:8px">For Administrators</h3><p style="color:var(--text-secondary);font-size:0.92rem">Filter complaints by category, severity, and status, verify AI insights alongside photos, and assign municipal departments.</p></div>' +
              '<div class="card card-hover"><div class="feature-icon">&#128274;</div><h3 style="margin-bottom:8px">Security &amp; Privacy First</h3><p style="color:var(--text-secondary);font-size:0.92rem">Firestore rules isolate private records, Gemini API keys remain server-only, and public map markers exclude citizen PII.</p></div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="home-section home-section-alt">' +
          '<div class="container">' +
            '<div class="section-heading">' +
              '<span class="page-eyebrow">How It Works</span>' +
              '<h2>Four Steps From Observation to Action</h2>' +
            '</div>' +
            '<div class="grid-4">' +
              '<div class="card card-hover"><div class="step-number">01</div><h3 style="margin-bottom:6px">Capture Photo</h3><p style="color:var(--text-secondary);font-size:0.88rem">Upload from camera or gallery with instant format and size checks.</p></div>' +
              '<div class="card card-hover"><div class="step-number">02</div><h3 style="margin-bottom:6px">AI Estimate</h3><p style="color:var(--text-secondary);font-size:0.88rem">Server-side Google Gemini suggests category and severity level.</p></div>' +
              '<div class="card card-hover"><div class="step-number">03</div><h3 style="margin-bottom:6px">Pin Location</h3><p style="color:var(--text-secondary);font-size:0.88rem">Attach GPS coordinates and refine the pin on OpenStreetMap.</p></div>' +
              '<div class="card card-hover"><div class="step-number">04</div><h3 style="margin-bottom:6px">Track Status</h3><p style="color:var(--text-secondary);font-size:0.88rem">Follow updates from Submitted through Resolved under one ID.</p></div>' +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="home-section">' +
          '<div class="container">' +
            '<div class="section-heading">' +
              '<span class="page-eyebrow">Supported Categories</span>' +
              '<h2>Civic Infrastructure Issues We Track</h2>' +
            '</div>' +
            '<div class="grid-3">' + categoryCards + '</div>' +
          '</div>' +
        '</section>' +

        '<section class="home-section home-section-alt">' +
          '<div class="container">' +
            '<div class="cta-banner">' +
              '<div>' +
                '<span style="font-size:0.78rem;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#34D399">See the Problem. Report the Problem. Improve the City.</span>' +
                '<h2>Help Make Your Neighborhood Safer Today</h2>' +
                '<p>Create a citizen account once Firebase is connected to submit reports and receive resolution notifications.</p>' +
              '</div>' +
              '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
                '<a href="#/register" class="btn btn-primary btn-lg">Create Account</a>' +
                '<a href="#/login" class="btn btn-outline-light btn-lg">Citizen Sign In</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function renderReport(queryParams) {
    const paramCat = queryParams.get('category');
    if (paramCat && CATEGORIES.some(function (c) { return c.id === paramCat; })) {
      state.selectedCategory = paramCat;
    }

    const categoryButtons = CATEGORIES.map(function (c) {
      const selected = state.selectedCategory === c.id ? ' selected' : '';
      return (
        '<button type="button" class="category-option' + selected + '" data-cat="' + c.id + '">' +
          '<span style="font-size:1.15rem">' + c.icon + '</span>' +
          '<span class="category-option-label">' + escapeHtml(c.shortLabel) + '</span>' +
        '</button>'
      );
    }).join('');

    root.innerHTML =
      '<div class="container page-section fade-up">' +
        '<div class="page-header">' +
          '<div>' +
            '<span class="page-eyebrow">Citizen Reporting</span>' +
            '<h1 class="page-title">Report a Civic Issue</h1>' +
            '<p class="page-subtitle">Upload a photograph, pin the GPS location on OpenStreetMap, and review details before submitting.</p>' +
          '</div>' +
          '<span class="badge badge-navy">' + escapeHtml(new Date().toLocaleString()) + '</span>' +
        '</div>' +

        '<form id="report-form" class="report-layout" novalidate>' +
          '<div class="form-stack">' +
            '<div class="card">' +
              '<h2 class="card-title">1. Select Issue Category</h2>' +
              '<p class="card-subtitle" style="margin-bottom:14px">Pick the infrastructure issue category.</p>' +
              '<div class="category-picker" id="category-picker">' + categoryButtons + '</div>' +
            '</div>' +

            '<div class="card">' +
              '<h2 class="card-title">2. Upload Photograph</h2>' +
              '<p class="card-subtitle" style="margin-bottom:14px">Accepted: JPEG, PNG, or WebP &middot; Max size: 5 MB.</p>' +
              '<input type="file" id="camera-input" accept="image/jpeg,image/png,image/webp" capture="environment" style="display:none" />' +
              '<input type="file" id="gallery-input" accept="image/jpeg,image/png,image/webp" style="display:none" />' +
              '<div id="upload-zone" class="upload-dropzone">' +
                '<div style="font-size:2rem;margin-bottom:6px">&#128247;</div>' +
                '<strong>Add photo evidence of the civic issue</strong>' +
                '<p class="form-hint" style="margin-top:4px">Clear daylight photos improve review and Gemini AI accuracy.</p>' +
                '<div class="upload-actions">' +
                  '<button type="button" id="btn-camera" class="btn btn-primary">Use Camera</button>' +
                  '<button type="button" id="btn-gallery" class="btn btn-outline">Choose from Gallery</button>' +
                '</div>' +
              '</div>' +
              '<div id="preview-wrap" style="display:none"></div>' +
              '<div id="image-error" class="alert alert-danger" style="display:none;margin-top:12px"></div>' +
            '</div>' +

            '<div class="card">' +
              '<h2 class="card-title">3. Describe the Issue</h2>' +
              '<div class="form-stack" style="margin-top:12px">' +
                '<div class="form-group">' +
                  '<label for="severity-select" class="form-label">Estimated Severity</label>' +
                  '<select id="severity-select" class="form-select"><option>Low</option><option selected>Medium</option><option>High</option></select>' +
                '</div>' +
                '<div class="form-group">' +
                  '<label for="desc-input" class="form-label">Issue Description <span id="desc-count" class="form-label-optional">0/1000</span></label>' +
                  '<textarea id="desc-input" class="form-textarea" maxlength="1000" placeholder="Describe what is damaged, safety risk, and how long it has been present..."></textarea>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="card">' +
              '<div class="card-header">' +
                '<div><h2 class="card-title">4. Location &amp; GPS Coordinates</h2><p class="card-subtitle">Use browser GPS or click on the map to set the exact pin.</p></div>' +
                '<button type="button" id="btn-gps" class="btn btn-outline btn-sm">&#128205; Use My GPS</button>' +
              '</div>' +
              '<div class="form-stack">' +
                '<div id="gps-feedback" style="display:none"></div>' +
                '<div class="form-group">' +
                  '<label for="address-input" class="form-label">Address or Location Name</label>' +
                  '<input id="address-input" type="text" class="form-input" placeholder="e.g., Near Central Library Gate 2, MG Road" />' +
                '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="form-group"><label for="lat-input" class="form-label">Latitude</label><input id="lat-input" type="number" step="0.000001" class="form-input" placeholder="12.971599" /></div>' +
                  '<div class="form-group"><label for="lng-input" class="form-label">Longitude</label><input id="lng-input" type="number" step="0.000001" class="form-input" placeholder="77.594566" /></div>' +
                '</div>' +
                '<div id="picker-map" class="picker-map-wrap"></div>' +
                '<span class="form-hint">Click anywhere on the OpenStreetMap preview to drop or move the marker.</span>' +
              '</div>' +
            '</div>' +

            '<div id="report-error" class="alert alert-danger" style="display:none"></div>' +
            '<div style="display:flex;gap:12px;flex-wrap:wrap">' +
              '<button type="submit" class="btn btn-primary btn-lg">Submit Complaint</button>' +
              '<a href="#/dashboard" class="btn btn-outline btn-lg">Cancel</a>' +
            '</div>' +
          '</div>' +

          '<aside class="sticky-sidebar">' +
            '<div class="ai-panel">' +
              '<h2 class="card-title" style="margin-bottom:6px">&#129302; Gemini AI Image Analysis</h2>' +
              '<p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:14px">Runs securely via Firebase Cloud Functions so the Gemini API key is never exposed in frontend code.</p>' +
              '<button type="button" id="btn-analyze" class="btn btn-navy btn-full">Analyze Uploaded Photo</button>' +
              '<div id="ai-notice" class="alert alert-warning" style="display:none;margin-top:12px"></div>' +
              '<p class="form-hint" style="margin-top:12px;padding-top:10px;border-top:1px solid #A7F3D0"><strong>Notice:</strong> AI output is an automated estimate and not an official safety assessment.</p>' +
            '</div>' +
          '</aside>' +
        '</form>' +
      '</div>';

    // Wire category buttons
    document.querySelectorAll('#category-picker .category-option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedCategory = btn.getAttribute('data-cat');
        document.querySelectorAll('#category-picker .category-option').forEach(function (el) {
          el.classList.toggle('selected', el === btn);
        });
      });
    });

    // Wire file upload
    const cameraInput = document.getElementById('camera-input');
    const galleryInput = document.getElementById('gallery-input');
    const uploadZone = document.getElementById('upload-zone');
    const previewWrap = document.getElementById('preview-wrap');
    const imageErr = document.getElementById('image-error');

    function handleFile(file) {
      imageErr.style.display = 'none';
      if (!file) return;
      if (ALLOWED_TYPES.indexOf(file.type) === -1) {
        imageErr.textContent = 'Unsupported format. Please choose a JPEG, PNG, or WebP photograph.';
        imageErr.style.display = 'block';
        return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        imageErr.textContent = 'Image is too large (' + formatBytes(file.size) + '). Max allowed size is 5 MB.';
        imageErr.style.display = 'block';
        return;
      }
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state.selectedFile = file;
      state.previewUrl = URL.createObjectURL(file);
      uploadZone.style.display = 'none';
      previewWrap.style.display = 'block';
      previewWrap.innerHTML =
        '<div class="image-preview-box">' +
          '<img src="' + state.previewUrl + '" alt="Selected civic issue preview" />' +
          '<div class="image-preview-bar">' +
            '<span><strong>' + escapeHtml(file.name) + '</strong> (' + formatBytes(file.size) + ')</span>' +
            '<button type="button" id="btn-remove-img" class="btn btn-outline btn-sm">Remove</button>' +
          '</div>' +
        '</div>';
      document.getElementById('btn-remove-img').addEventListener('click', function () {
        if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
        state.selectedFile = null;
        state.previewUrl = '';
        cameraInput.value = '';
        galleryInput.value = '';
        previewWrap.style.display = 'none';
        uploadZone.style.display = 'block';
      });
    }

    document.getElementById('btn-camera').addEventListener('click', function () { cameraInput.click(); });
    document.getElementById('btn-gallery').addEventListener('click', function () { galleryInput.click(); });
    cameraInput.addEventListener('change', function (e) { handleFile(e.target.files[0]); });
    galleryInput.addEventListener('change', function (e) { handleFile(e.target.files[0]); });

    // Description counter
    const descInput = document.getElementById('desc-input');
    const descCount = document.getElementById('desc-count');
    descInput.addEventListener('input', function () {
      descCount.textContent = descInput.value.length + '/1000';
    });

    // Init Leaflet picker map
    const latInput = document.getElementById('lat-input');
    const lngInput = document.getElementById('lng-input');
    const gpsFeedback = document.getElementById('gps-feedback');

    function setPin(lat, lng) {
      state.latitude = Number(lat.toFixed(6));
      state.longitude = Number(lng.toFixed(6));
      latInput.value = state.latitude;
      lngInput.value = state.longitude;
      if (state.activeMap && window.L) {
        if (!state.pickerMarker) {
          state.pickerMarker = window.L.marker([state.latitude, state.longitude]).addTo(state.activeMap);
        } else {
          state.pickerMarker.setLatLng([state.latitude, state.longitude]);
        }
        state.activeMap.setView([state.latitude, state.longitude], Math.max(state.activeMap.getZoom(), 15));
      }
    }

    if (window.L) {
      state.activeMap = window.L.map('picker-map').setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(state.activeMap);
      state.activeMap.on('click', function (e) {
        setPin(e.latlng.lat, e.latlng.lng);
        gpsFeedback.className = 'alert alert-success';
        gpsFeedback.textContent = 'Map pin updated to ' + state.latitude + ', ' + state.longitude + '.';
        gpsFeedback.style.display = 'block';
      });
    } else {
      document.getElementById('picker-map').innerHTML =
        '<div class="empty-state" style="height:100%"><p class="empty-state-desc">OpenStreetMap library could not load (check internet connection).</p></div>';
    }

    document.getElementById('btn-gps').addEventListener('click', function () {
      if (!navigator.geolocation) {
        gpsFeedback.className = 'alert alert-warning';
        gpsFeedback.textContent = 'Geolocation is not supported in this browser. Click on the map instead.';
        gpsFeedback.style.display = 'block';
        return;
      }
      gpsFeedback.className = 'alert alert-info';
      gpsFeedback.textContent = 'Requesting GPS location…';
      gpsFeedback.style.display = 'block';
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          setPin(pos.coords.latitude, pos.coords.longitude);
          gpsFeedback.className = 'alert alert-success';
          gpsFeedback.textContent = 'GPS location captured (±' + Math.round(pos.coords.accuracy) + ' m accuracy).';
        },
        function () {
          gpsFeedback.className = 'alert alert-warning';
          gpsFeedback.textContent = 'Location permission denied or unavailable. Click directly on the map to pin the location.';
        },
        { enableHighAccuracy: true, timeout: 12000 }
      );
    });

    // Honest AI analysis button
    document.getElementById('btn-analyze').addEventListener('click', function () {
      const aiNotice = document.getElementById('ai-notice');
      if (!state.selectedFile) {
        aiNotice.textContent = 'Upload a photograph first before running AI analysis.';
        aiNotice.style.display = 'block';
        return;
      }
      aiNotice.innerHTML =
        '<strong>Pending Server Configuration:</strong> AI analysis invokes the secure Firebase Cloud Function (<code>analyzeCivicIssue</code>) with a server-side Gemini API key. No fake AI results are generated in standalone mode.';
      aiNotice.style.display = 'block';
      showToast('warning', 'Gemini AI Pending Setup', 'Deploy the Cloud Function with your server-side Gemini API secret to enable live analysis.');
    });

    // Honest form submission
    document.getElementById('report-form').addEventListener('submit', function (e) {
      e.preventDefault();
      const errBox = document.getElementById('report-error');
      errBox.style.display = 'none';
      const desc = descInput.value.trim();
      const addr = document.getElementById('address-input').value.trim();

      if (!state.selectedFile) {
        errBox.textContent = 'Please upload or capture a photograph of the issue.';
        errBox.style.display = 'block';
        return;
      }
      if (desc.length < 15) {
        errBox.textContent = 'Please enter a clear issue description (at least 15 characters).';
        errBox.style.display = 'block';
        return;
      }
      if (addr.length < 5) {
        errBox.textContent = 'Please enter a street address, landmark, or location name.';
        errBox.style.display = 'block';
        return;
      }
      errBox.className = 'alert alert-warning';
      errBox.innerHTML =
        '<strong>All inputs validated!</strong> Live complaint submission requires connecting Firebase Storage and Cloud Firestore (configure <code>.env</code> in the React/Vite project).';
      errBox.style.display = 'block';
      showToast('warning', 'Backend Pending Setup', 'Connect Firebase to save complaints securely.');
    });
  }

  function renderMap() {
    const chips = '<button type="button" class="chip active">All Categories</button>' +
      CATEGORIES.map(function (c) {
        return '<button type="button" class="chip">' + escapeHtml(c.shortLabel) + '</button>';
      }).join('');
    const statusOpts = STATUSES.map(function (s) {
      return '<option>' + escapeHtml(s) + '</option>';
    }).join('');

    root.innerHTML =
      '<div class="container page-section fade-up">' +
        '<div class="page-header">' +
          '<div><span class="page-eyebrow">Interactive OpenStreetMap</span><h1 class="page-title">Public Civic Issue Map</h1><p class="page-subtitle">Explore reported infrastructure issues without exposing citizens&rsquo; private information.</p></div>' +
          '<span class="badge badge-green">&#128274; Privacy Protected</span>' +
        '</div>' +
        '<div class="chip-row">' + chips + '</div>' +
        '<div class="map-layout">' +
          '<aside class="card card-compact">' +
            '<div class="form-group" style="margin-bottom:14px"><label class="form-label" for="status-select">Filter by Status</label><select id="status-select" class="form-select"><option>All Statuses</option>' + statusOpts + '</select></div>' +
            '<div class="empty-state" style="padding:26px 12px">' +
              '<div class="empty-state-icon">&#128205;</div>' +
              '<strong>No Public Pins Loaded</strong>' +
              '<p class="empty-state-desc" style="font-size:0.83rem">Connect Firebase Firestore and the anonymized <code>publicIssues</code> collection to display live reported issue markers.</p>' +
            '</div>' +
          '</aside>' +
          '<div id="public-map" class="map-frame"></div>' +
        '</div>' +
      '</div>';

    if (window.L) {
      state.activeMap = window.L.map('public-map').setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(state.activeMap);
    } else {
      document.getElementById('public-map').innerHTML =
        '<div class="empty-state" style="height:100%"><p class="empty-state-desc">OpenStreetMap library could not load.</p></div>';
    }
  }

  function renderAuth(mode) {
    const isAdmin = mode === 'admin';
    const isRegister = mode === 'register';
    const isReset = mode === 'reset';

    if (isReset) {
      root.innerHTML =
        '<div class="auth-page fade-up">' +
          '<div class="auth-shell auth-shell-single"><div class="auth-form-pane">' +
            '<span class="page-eyebrow">Account Recovery</span>' +
            '<h1 style="font-size:1.6rem;margin-bottom:6px">Reset Password</h1>' +
            '<p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px">Enter your registered email to request a Firebase reset link.</p>' +
            '<div class="alert alert-warning" style="margin-bottom:16px"><strong>Pending Firebase Configuration:</strong> Live password reset emails require Firebase Authentication.</div>' +
            '<form id="auth-form" class="form-stack">' +
              '<div class="form-group"><label class="form-label">Email Address</label><input type="email" class="form-input" required placeholder="you@example.com" /></div>' +
              '<button type="submit" class="btn btn-primary btn-lg btn-full">Send Reset Link</button>' +
            '</form>' +
            '<p class="auth-footer-link"><a href="#/login">&larr; Back to Sign In</a></p>' +
          '</div></div>' +
        '</div>';
    } else {
      const title = isAdmin ? 'Administrator Login' : isRegister ? 'Create Citizen Account' : 'Citizen Sign In';
      const asideTitle = isAdmin ? 'Restricted Console' : 'Citizen Access Portal';
      root.innerHTML =
        '<div class="auth-page fade-up">' +
          '<div class="auth-shell">' +
            '<div class="auth-aside">' +
              '<div>' +
                '<span class="badge badge-green">' + (isAdmin ? 'Verified Claim Required' : 'CivicEye AI') + '</span>' +
                '<h2>' + asideTitle + '</h2>' +
                '<p>' + (isAdmin ? 'Only accounts with a server-verified Firebase custom claim (admin: true) can manage complaints.' : 'Sign in to report civic issues, review Gemini AI estimates, and track complaint resolution.') + '</p>' +
                '<ul><li>&#10004; Privacy-first data isolation</li><li>&#10004; No self-assigned admin roles</li><li>&#10004; Honest backend status checks</li></ul>' +
              '</div>' +
              '<p style="font-size:0.82rem"><a href="#/' + (isAdmin ? 'login' : 'admin/login') + '" style="color:#34D399;font-weight:600">' + (isAdmin ? 'Switch to Citizen Sign In' : 'Use Administrator Portal') + '</a></p>' +
            '</div>' +
            '<div class="auth-form-pane">' +
              '<span class="page-eyebrow">' + (isAdmin ? 'Role-Verified Access' : 'Authentication') + '</span>' +
              '<h1 style="font-size:1.6rem;margin-bottom:6px">' + title + '</h1>' +
              '<div class="alert alert-warning" style="margin:14px 0 18px"><strong>Pending Firebase Configuration:</strong> Connect Firebase Authentication to enable live sign-in. CivicEye AI never simulates login success.</div>' +
              '<form id="auth-form" class="form-stack">' +
                (isRegister ? '<div class="form-group"><label class="form-label">Full Name</label><input type="text" class="form-input" required placeholder="Enter your full name" /></div>' : '') +
                '<div class="form-group"><label class="form-label">Email Address</label><input type="email" class="form-input" required placeholder="you@example.com" /></div>' +
                '<div class="form-group"><label class="form-label">Password' + (!isRegister && !isAdmin ? ' <a href="#/reset-password" style="color:var(--navy-700);font-size:0.8rem">Forgot?</a>' : '') + '</label><input type="password" class="form-input" required minlength="8" placeholder="Enter password" /></div>' +
                '<button type="submit" class="btn ' + (isAdmin ? 'btn-navy' : 'btn-primary') + ' btn-lg btn-full">' + title + '</button>' +
              '</form>' +
              (!isAdmin ? '<p class="auth-footer-link">' + (isRegister ? 'Already registered? <a href="#/login">Sign in</a>' : 'New here? <a href="#/register">Create account</a>') + '</p>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
    }

    document.getElementById('auth-form').addEventListener('submit', function (e) {
      e.preventDefault();
      showToast('warning', 'Firebase Not Connected', 'Configure Firebase Authentication credentials to sign in.');
    });
  }

  function renderDashboard() {
    root.innerHTML =
      '<div class="container page-section fade-up">' +
        '<div class="page-header">' +
          '<div><span class="page-eyebrow">Citizen Dashboard</span><h1 class="page-title">Your Civic Issue Overview</h1><p class="page-subtitle">Track submitted complaints, review status history, and report new issues.</p></div>' +
          '<a href="#/report" class="btn btn-primary">+ Report New Issue</a>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="stat-card"><div><div class="stat-label">Total Complaints</div><div class="stat-value">&mdash;</div></div><div class="stat-icon" style="background:#EFF6FF;color:#1D4ED8">&#128196;</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Pending / Active</div><div class="stat-value">&mdash;</div></div><div class="stat-icon" style="background:#FEF3C7;color:#B45309">&#9203;</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Under Review</div><div class="stat-value">&mdash;</div></div><div class="stat-icon" style="background:#F3E8FF;color:#6D28D9">&#128269;</div></div>' +
          '<div class="stat-card"><div><div class="stat-label">Resolved</div><div class="stat-value">&mdash;</div></div><div class="stat-icon" style="background:#ECFDF5;color:#047857">&#9989;</div></div>' +
        '</div>' +
        '<div class="card empty-state">' +
          '<div class="empty-state-icon">&#128274;</div>' +
          '<h3>Sign In &amp; Firebase Setup Required</h3>' +
          '<p class="empty-state-desc">No hardcoded complaint records are shown. Connect Firebase Authentication and Cloud Firestore to view your private complaint history and live statistics.</p>' +
          '<div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap;justify-content:center"><a href="#/login" class="btn btn-primary">Citizen Sign In</a><a href="#/report" class="btn btn-outline">Preview Report Form</a></div>' +
        '</div>' +
      '</div>';
  }

  function router() {
    destroyMap();
    setMobileMenu(false);

    const rawHash = window.location.hash.slice(1) || '/';
    const parts = rawHash.split('?');
    const path = parts[0] || '/';
    const queryParams = new URLSearchParams(parts[1] || '');

    updateActiveNav(path);

    if (path === '/') renderHome();
    else if (path === '/report') renderReport(queryParams);
    else if (path === '/map') renderMap();
    else if (path === '/dashboard') renderDashboard();
    else if (path === '/login') renderAuth('login');
    else if (path === '/register') renderAuth('register');
    else if (path === '/reset-password') renderAuth('reset');
    else if (path === '/admin/login' || path === '/admin') renderAuth('admin');
    else renderHome();

    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', router);
  window.addEventListener('DOMContentLoaded', router);
  router();
})();

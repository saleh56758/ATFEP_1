// main.js - Custom JavaScript for Agricultural Platform

// DOM Elements
document.addEventListener('DOMContentLoaded', function() {
    // Initialize all components
    initMobileMenu();
    initSmoothScroll();
    initBackToTop();
    initImageGallery();
    initContactForm();
    initLazyLoading();
    initLandFilters();
    initAnimations();
    initCounters();
    initTestimonialSlider();
    initProgramTabs();
    initInquiryModal();
    initMapView();
    initFaqAccordion();
    initSearchSuggestions();
    initNotificationSystem();
});

// ==================== MOBILE MENU ====================
function initMobileMenu() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const overlay = document.querySelector('.overlay');
    
    if (!menuToggle || !navMenu) return;
    
    menuToggle.addEventListener('click', function() {
        this.classList.toggle('active');
        navMenu.classList.toggle('active');
        document.body.classList.toggle('menu-open');
        
        if (overlay) {
            overlay.classList.toggle('active');
        }
    });
    
    // Close menu when clicking on overlay
    if (overlay) {
        overlay.addEventListener('click', function() {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.classList.remove('menu-open');
            this.classList.remove('active');
        });
    }
    
    // Close menu on window resize
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768 && navMenu.classList.contains('active')) {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.classList.remove('menu-open');
            if (overlay) overlay.classList.remove('active');
        }
    });
}

// ==================== SMOOTH SCROLL ====================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            
            if (href === '#' || href === '') return;
            
            const target = document.querySelector(href);
            if (!target) return;
            
            e.preventDefault();
            
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    });
}

// ==================== BACK TO TOP ====================
function initBackToTop() {
    const backToTopBtn = document.getElementById('back-to-top');
    
    if (!backToTopBtn) return;
    
    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 300) {
            backToTopBtn.classList.add('show');
        } else {
            backToTopBtn.classList.remove('show');
        }
    });
    
    backToTopBtn.addEventListener('click', function(e) {
        e.preventDefault();
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ==================== IMAGE GALLERY ====================
function initImageGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxClose = document.querySelector('.lightbox-close');
    const lightboxPrev = document.querySelector('.lightbox-prev');
    const lightboxNext = document.querySelector('.lightbox-next');
    
    if (!galleryItems.length) return;
    
    let currentIndex = 0;
    
    // Open lightbox
    galleryItems.forEach((item, index) => {
        item.addEventListener('click', function() {
            if (!lightbox) return;
            
            const img = this.querySelector('img');
            if (!img) return;
            
            currentIndex = index;
            
            lightbox.classList.add('active');
            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
            
            document.body.style.overflow = 'hidden';
        });
    });
    
    // Close lightbox
    if (lightboxClose) {
        lightboxClose.addEventListener('click', closeLightbox);
    }
    
    if (lightbox) {
        lightbox.addEventListener('click', function(e) {
            if (e.target === lightbox) {
                closeLightbox();
            }
        });
    }
    
    // Navigate lightbox
    if (lightboxPrev) {
        lightboxPrev.addEventListener('click', function() {
            currentIndex = (currentIndex - 1 + galleryItems.length) % galleryItems.length;
            updateLightboxImage();
        });
    }
    
    if (lightboxNext) {
        lightboxNext.addEventListener('click', function() {
            currentIndex = (currentIndex + 1) % galleryItems.length;
            updateLightboxImage();
        });
    }
    
    // Keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (!lightbox || !lightbox.classList.contains('active')) return;
        
        if (e.key === 'Escape') {
            closeLightbox();
        } else if (e.key === 'ArrowLeft') {
            currentIndex = (currentIndex - 1 + galleryItems.length) % galleryItems.length;
            updateLightboxImage();
        } else if (e.key === 'ArrowRight') {
            currentIndex = (currentIndex + 1) % galleryItems.length;
            updateLightboxImage();
        }
    });
    
    function updateLightboxImage() {
        const img = galleryItems[currentIndex].querySelector('img');
        if (img && lightboxImg) {
            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
        }
    }
    
    function closeLightbox() {
        if (!lightbox) return;
        
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// ==================== CONTACT FORM ====================
function initContactForm() {
    const contactForm = document.getElementById('contact-form');
    
    if (!contactForm) return;
    
    contactForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Clear previous errors
        clearFormErrors();
        
        // Validate form
        const isValid = validateContactForm();
        
        if (!isValid) return;
        
        // Show loading state
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner"></span> Sending...';
        
        try {
            const formData = new FormData(contactForm);
            
            const response = await fetch('/contact', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (data.success) {
                showNotification('Message sent successfully! We\'ll contact you soon.', 'success');
                contactForm.reset();
            } else {
                showNotification(data.message || 'Error sending message. Please try again.', 'error');
            }
        } catch (error) {
            showNotification('Network error. Please check your connection.', 'error');
            console.error('Contact form error:', error);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });
    
    // Real-time validation
    contactForm.querySelectorAll('input, textarea, select').forEach(field => {
        field.addEventListener('blur', function() {
            validateField(this);
        });
        
        field.addEventListener('input', function() {
            if (this.classList.contains('error')) {
                validateField(this);
            }
        });
    });
}

function validateContactForm() {
    let isValid = true;
    
    const fields = [
        { id: 'name', required: true, minLength: 2 },
        { id: 'email', required: true, type: 'email' },
        { id: 'subject', required: true, minLength: 3 },
        { id: 'message', required: true, minLength: 10 }
    ];
    
    fields.forEach(field => {
        const element = document.getElementById(field.id);
        if (!validateField(element, field)) {
            isValid = false;
        }
    });
    
    return isValid;
}

function validateField(element, rules = {}) {
    if (!element) return true;
    
    const value = element.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Required validation
    if (rules.required && !value) {
        isValid = false;
        errorMessage = `${element.placeholder || 'This field'} is required`;
    }
    
    // Email validation
    if (isValid && rules.type === 'email' && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            isValid = false;
            errorMessage = 'Please enter a valid email address';
        }
    }
    
    // Min length validation
    if (isValid && rules.minLength && value.length < rules.minLength) {
        isValid = false;
        errorMessage = `${element.placeholder || 'This field'} must be at least ${rules.minLength} characters`;
    }
    
    // Update UI
    const formGroup = element.closest('.form-group');
    if (formGroup) {
        const errorElement = formGroup.querySelector('.error-message');
        
        if (!isValid) {
            element.classList.add('error');
            
            if (errorElement) {
                errorElement.textContent = errorMessage;
                errorElement.style.display = 'block';
            } else {
                const error = document.createElement('div');
                error.className = 'error-message';
                error.textContent = errorMessage;
                formGroup.appendChild(error);
            }
        } else {
            element.classList.remove('error');
            if (errorElement) {
                errorElement.style.display = 'none';
            }
        }
    }
    
    return isValid;
}

function clearFormErrors() {
    document.querySelectorAll('.error-message').forEach(el => el.remove());
    document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

// ==================== LAZY LOADING ====================
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    if (!images.length) return;
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.add('loaded');
                
                if (img.dataset.srcset) {
                    img.srcset = img.dataset.srcset;
                }
                
                observer.unobserve(img);
            }
        });
    }, {
        rootMargin: '50px 0px',
        threshold: 0.1
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// ==================== LAND FILTERS ====================
function initLandFilters() {
    const filterForm = document.getElementById('land-filters');
    const landGrid = document.querySelector('.lands-grid');
    const loadMoreBtn = document.getElementById('load-more-lands');
    
    if (!filterForm) return;
    
    let currentPage = 1;
    let isLoading = false;
    let hasMore = true;
    
    // Filter form submission
    filterForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(filterForm);
        const params = new URLSearchParams(formData);
        
        currentPage = 1;
        await loadLands(params, true);
    });
    
    // Load more button
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', async function() {
            if (isLoading || !hasMore) return;
            
            currentPage++;
            
            const formData = new FormData(filterForm);
            const params = new URLSearchParams(formData);
            params.set('page', currentPage);
            
            await loadLands(params, false);
        });
    }
    
    // Price range slider
    const priceRange = document.getElementById('price-range');
    const priceMin = document.getElementById('price-min');
    const priceMax = document.getElementById('price-max');
    const priceMinDisplay = document.getElementById('price-min-display');
    const priceMaxDisplay = document.getElementById('price-max-display');
    
    if (priceRange) {
        noUiSlider.create(priceRange, {
            start: [0, 10000000],
            connect: true,
            range: {
                'min': 0,
                'max': 10000000
            },
            format: {
                to: function(value) {
                    return Math.round(value);
                },
                from: function(value) {
                    return Number(value);
                }
            }
        });
        
        priceRange.noUiSlider.on('update', function(values, handle) {
            if (handle === 0) {
                priceMin.value = values[0];
                priceMinDisplay.textContent = formatCurrency(values[0]);
            } else {
                priceMax.value = values[1];
                priceMaxDisplay.textContent = formatCurrency(values[1]);
            }
        });
    }
    
    // Location search with autocomplete
    const locationInput = document.getElementById('location-search');
    if (locationInput) {
        locationInput.addEventListener('input', debounce(function() {
            const query = this.value;
            if (query.length < 3) return;
            
            // Fetch location suggestions
            fetch(`/api/locations?q=${encodeURIComponent(query)}`)
                .then(response => response.json())
                .then(data => {
                    showLocationSuggestions(data.locations);
                })
                .catch(error => console.error('Error fetching locations:', error));
        }, 300));
    }
}

async function loadLands(params, replace = false) {
    const landGrid = document.querySelector('.lands-grid');
    const loadMoreBtn = document.getElementById('load-more-lands');
    const loadingSpinner = document.getElementById('loading-spinner');
    
    if (!landGrid) return;
    
    try {
        isLoading = true;
        if (loadingSpinner) loadingSpinner.style.display = 'block';
        
        const response = await fetch(`/api/lands?${params.toString()}`);
        const data = await response.json();
        
        if (data.success) {
            if (replace) {
                landGrid.innerHTML = '';
            }
            
            renderLands(data.lands, landGrid);
            
            hasMore = data.page < data.total_pages;
            if (loadMoreBtn) {
                loadMoreBtn.style.display = hasMore ? 'block' : 'none';
            }
        }
    } catch (error) {
        console.error('Error loading lands:', error);
        showNotification('Error loading lands. Please try again.', 'error');
    } finally {
        isLoading = false;
        if (loadingSpinner) loadingSpinner.style.display = 'none';
    }
}

function renderLands(lands, container) {
    lands.forEach(land => {
        const card = createLandCard(land);
        container.appendChild(card);
    });
}

function createLandCard(land) {
    const card = document.createElement('div');
    card.className = 'land-card';
    
    card.innerHTML = `
        <div class="land-card__image">
            <img src="${land.image}" alt="${land.title}" loading="lazy">
            ${land.is_featured ? '<span class="badge featured">Featured</span>' : ''}
        </div>
        <div class="land-card__content">
            <h3 class="land-card__title">
                <a href="${land.url}">${land.title}</a>
            </h3>
            <div class="land-card__location">
                <i class="icon-location"></i>
                <span>${land.location}</span>
            </div>
            <div class="land-card__details">
                <div class="land-card__size">
                    <i class="icon-size"></i>
                    <span>${land.size.toFixed(1)} acres</span>
                </div>
                <div class="land-card__price">
                    <span class="price">${formatCurrency(land.price)}</span>
                </div>
            </div>
            <p class="land-card__description">${land.description}</p>
            <a href="${land.url}" class="btn btn-outline">View Details</a>
        </div>
    `;
    
    return card;
}

// ==================== ANIMATIONS ====================
function initAnimations() {
    const animatedElements = document.querySelectorAll('[data-animate]');
    
    if (!animatedElements.length) return;
    
    const animationObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const animation = element.dataset.animate || 'fadeIn';
                
                element.classList.add('animated', animation);
                
                // Don't unobserve if animation should repeat
                if (!element.dataset.animateRepeat) {
                    animationObserver.unobserve(element);
                }
            }
        });
    }, {
        threshold: 0.2,
        rootMargin: '0px 0px -50px 0px'
    });
    
    animatedElements.forEach(element => animationObserver.observe(element));
}

// ==================== COUNTERS ====================
function initCounters() {
    const counters = document.querySelectorAll('.counter');
    
    if (!counters.length) return;
    
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const counter = entry.target;
                const target = parseInt(counter.dataset.target) || 0;
                const duration = parseInt(counter.dataset.duration) || 2000;
                
                animateCounter(counter, target, duration);
                counterObserver.unobserve(counter);
            }
        });
    }, {
        threshold: 0.5
    });
    
    counters.forEach(counter => counterObserver.observe(counter));
}

function animateCounter(element, target, duration) {
    const start = 0;
    const increment = target / (duration / 16); // 60fps
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        
        if (current >= target) {
            element.textContent = target.toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current).toLocaleString();
        }
    }, 16);
}

// ==================== TESTIMONIAL SLIDER ====================
function initTestimonialSlider() {
    const slider = document.querySelector('.testimonials-slider');
    
    if (!slider) return;
    
    const slides = slider.querySelectorAll('.testimonial-slide');
    const prevBtn = slider.querySelector('.slider-prev');
    const nextBtn = slider.querySelector('.slider-next');
    const dots = slider.querySelectorAll('.slider-dot');
    
    if (!slides.length) return;
    
    let currentSlide = 0;
    let slideInterval;
    
    function showSlide(index) {
        if (index < 0) index = slides.length - 1;
        if (index >= slides.length) index = 0;
        
        slides.forEach(slide => slide.classList.remove('active'));
        slides[index].classList.add('active');
        
        if (dots.length) {
            dots.forEach(dot => dot.classList.remove('active'));
            dots[index].classList.add('active');
        }
        
        currentSlide = index;
    }
    
    function nextSlide() {
        showSlide(currentSlide + 1);
    }
    
    function prevSlide() {
        showSlide(currentSlide - 1);
    }
    
    // Event listeners
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            prevSlide();
            resetInterval();
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            nextSlide();
            resetInterval();
        });
    }
    
    if (dots.length) {
        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                showSlide(index);
                resetInterval();
            });
        });
    }
    
    // Auto advance
    function startInterval() {
        slideInterval = setInterval(nextSlide, 5000);
    }
    
    function resetInterval() {
        clearInterval(slideInterval);
        startInterval();
    }
    
    // Pause on hover
    slider.addEventListener('mouseenter', () => {
        clearInterval(slideInterval);
    });
    
    slider.addEventListener('mouseleave', () => {
        startInterval();
    });
    
    // Initialize
    showSlide(0);
    startInterval();
}

// ==================== PROGRAM TABS ====================
function initProgramTabs() {
    const tabContainer = document.querySelector('.program-tabs');
    
    if (!tabContainer) return;
    
    const tabs = tabContainer.querySelectorAll('.tab-btn');
    const contents = document.querySelectorAll('.tab-content');
    
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            const target = this.dataset.tab;
            
            // Update tabs
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            // Update content
            contents.forEach(content => {
                content.classList.remove('active');
                if (content.id === target) {
                    content.classList.add('active');
                }
            });
            
            // Update URL hash
            window.location.hash = target;
        });
    });
    
    // Check URL hash on load
    if (window.location.hash) {
        const target = window.location.hash.substring(1);
        const targetTab = tabContainer.querySelector(`[data-tab="${target}"]`);
        if (targetTab) {
            targetTab.click();
        }
    }
}

// ==================== INQUIRY MODAL ====================
function initInquiryModal() {
    const modalTriggers = document.querySelectorAll('[data-modal="inquiry"]');
    const modal = document.getElementById('inquiry-modal');
    const closeBtn = modal ? modal.querySelector('.modal-close') : null;
    
    if (!modalTriggers.length || !modal) return;
    
    modalTriggers.forEach(trigger => {
        trigger.addEventListener('click', function(e) {
            e.preventDefault();
            
            const landId = this.dataset.landId;
            const programId = this.dataset.programId;
            
            if (landId) {
                document.getElementById('inquiry-land-id').value = landId;
            }
            
            if (programId) {
                document.getElementById('inquiry-program-id').value = programId;
            }
            
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    });
    
    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeModal();
            }
        });
    }
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
            closeModal();
        }
    });
    
    function closeModal() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        
        // Reset form
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
    }
}

// ==================== MAP VIEW ====================
function initMapView() {
    const mapContainer = document.getElementById('map-view');
    
    if (!mapContainer) return;
    
    // Initialize map (you'll need to include a mapping library like Leaflet)
    // This is a placeholder for map initialization
    console.log('Map view initialized');
    
    // Add markers for land locations
    const lands = mapContainer.dataset.lands ? JSON.parse(mapContainer.dataset.lands) : [];
    
    lands.forEach(land => {
        if (land.latitude && land.longitude) {
            // Add marker to map
            console.log('Adding marker for:', land.title);
        }
    });
}

// ==================== FAQ ACCORDION ====================
function initFaqAccordion() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        if (!question || !answer) return;
        
        question.addEventListener('click', function() {
            const isOpen = item.classList.contains('active');
            
            // Close all other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                    const otherAnswer = otherItem.querySelector('.faq-answer');
                    if (otherAnswer) {
                        otherAnswer.style.maxHeight = null;
                    }
                }
            });
            
            // Toggle current item
            item.classList.toggle('active');
            
            if (!isOpen) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                answer.style.maxHeight = null;
            }
        });
    });
}

// ==================== SEARCH SUGGESTIONS ====================
function initSearchSuggestions() {
    const searchInput = document.getElementById('search-input');
    const suggestionsContainer = document.getElementById('search-suggestions');
    
    if (!searchInput || !suggestionsContainer) return;
    
    searchInput.addEventListener('input', debounce(async function() {
        const query = this.value.trim();
        
        if (query.length < 2) {
            suggestionsContainer.innerHTML = '';
            suggestionsContainer.classList.remove('active');
            return;
        }
        
        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();
            
            if (data.suggestions && data.suggestions.length) {
                renderSuggestions(data.suggestions);
                suggestionsContainer.classList.add('active');
            } else {
                suggestionsContainer.classList.remove('active');
            }
        } catch (error) {
            console.error('Search error:', error);
        }
    }, 300));
    
    // Close suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !suggestionsContainer.contains(e.target)) {
            suggestionsContainer.classList.remove('active');
        }
    });
    
    function renderSuggestions(suggestions) {
        suggestionsContainer.innerHTML = '';
        
        suggestions.forEach(suggestion => {
            const item = document.createElement('a');
            item.href = suggestion.url;
            item.className = 'suggestion-item';
            
            item.innerHTML = `
                <div class="suggestion-title">${suggestion.title}</div>
                <div class="suggestion-type">${suggestion.type}</div>
            `;
            
            suggestionsContainer.appendChild(item);
        });
    }
}

// ==================== NOTIFICATION SYSTEM ====================
function initNotificationSystem() {
    // Create notification container if it doesn't exist
    if (!document.getElementById('notification-container')) {
        const container = document.createElement('div');
        container.id = 'notification-container';
        document.body.appendChild(container);
    }
}

function showNotification(message, type = 'info', duration = 5000) {
    const container = document.getElementById('notification-container');
    
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Add icon based on type
    let icon = '';
    switch (type) {
        case 'success':
            icon = '✓';
            break;
        case 'error':
            icon = '✗';
            break;
        case 'warning':
            icon = '⚠';
            break;
        default:
            icon = 'ℹ';
    }
    
    notification.innerHTML = `
        <div class="notification-icon">${icon}</div>
        <div class="notification-content">${message}</div>
        <button class="notification-close">&times;</button>
    `;
    
    container.appendChild(notification);
    
    // Trigger animation
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Auto remove
    const timeout = setTimeout(() => {
        removeNotification(notification);
    }, duration);
    
    // Close button
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        clearTimeout(timeout);
        removeNotification(notification);
    });
}

function removeNotification(notification) {
    notification.classList.remove('show');
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

// ==================== UTILITY FUNCTIONS ====================

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Format currency
function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(value);
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

// Get query parameter
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

// Copy to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showNotification('Copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Could not copy text: ', err);
        showNotification('Failed to copy', 'error');
    });
}

// Toggle dark mode
function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    
    showNotification(isDark ? 'Dark mode enabled' : 'Light mode enabled', 'info');
}

// Check for saved dark mode preference
if (localStorage.getItem('darkMode') === 'true') {
    document.body.classList.add('dark-mode');
}

// Export functions for use in other scripts
window.utils = {
    formatCurrency,
    formatDate,
    showNotification,
    copyToClipboard,
    toggleDarkMode,
    getQueryParam
};
// API Endpoints - Anda bisa menggunakan salah satu dari API ini
const API_ENDPOINTS = {
    // RapidAPI TikTok Scraper (Gratis dengan limit)
    rapidapi: 'https://tiktok-scraper7.p.rapidapi.com/',
    
    // SSSTik API (Gratis, no key needed)
    sssTik: 'https://ssstik.io/abc',
    
    // Tikwm API (Gratis)
    tikwm: 'https://www.tikwm.com/api/',
    
    // TikDL API (Gratis)
    tikdl: 'https://api.tikdl.net/tiktok/info'
};

// Fungsi untuk menampilkan toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Fungsi untuk extract hashtags dari caption
function extractHashtags(caption) {
    const hashtagRegex = /#[\w\u0590-\u05ff]+/gi;
    const hashtags = caption.match(hashtagRegex) || [];
    return hashtags;
}

// Fungsi untuk format angka (1000 -> 1K)
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

// Fungsi untuk extract video ID dari URL TikTok
function extractVideoId(url) {
    const patterns = [
        /tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
        /tiktok\.com\/v\/(\d+)/,
        /vm\.tiktok\.com\/(\w+)/,
        /vt\.tiktok\.com\/(\w+)/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    
    return null;
}

// Fungsi untuk mendapatkan caption menggunakan TikWM API (Gratis, tanpa API key)
async function getCaptionFromTikWM(url) {
    try {
        const response = await fetch(API_ENDPOINTS.tikwm, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                url: url,
                hd: '1'
            })
        });
        
        if (!response.ok) {
            throw new Error('Gagal mengambil data dari server');
        }
        
        const data = await response.json();
        
        if (data.code !== 0) {
            throw new Error(data.msg || 'Gagal mengambil data video');
        }
        
        return {
            author: '@' + data.data.author.unique_id,
            authorName: data.data.author.nickname,
            caption: data.data.title || 'Tidak ada caption',
            likes: formatNumber(data.data.digg_count),
            comments: formatNumber(data.data.comment_count),
            shares: formatNumber(data.data.share_count),
            views: formatNumber(data.data.play_count),
            thumbnail: data.data.cover
        };
    } catch (error) {
        console.error('TikWM API Error:', error);
        throw error;
    }
}

// Fungsi untuk mendapatkan caption menggunakan SSSTik (Fallback)
async function getCaptionFromSSSTik(url) {
    try {
        // SSSTik menggunakan form submission
        const formData = new FormData();
        formData.append('id', url);
        formData.append('locale', 'id');
        formData.append('tt', 'RFBiZ3Bi');
        
        const response = await fetch('https://ssstik.io/abc?url=dl', {
            method: 'POST',
            body: formData
        });
        
        const html = await response.text();
        
        // Parse HTML untuk extract data
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Extract caption dari HTML
        const captionElement = doc.querySelector('.maintext');
        const caption = captionElement ? captionElement.textContent.trim() : 'Tidak ada caption';
        
        // Extract author info
        const authorElement = doc.querySelector('.user');
        const author = authorElement ? authorElement.textContent.trim() : 'Unknown';
        
        return {
            author: author,
            authorName: author,
            caption: caption,
            likes: 'N/A',
            comments: 'N/A',
            shares: 'N/A',
            views: 'N/A'
        };
    } catch (error) {
        console.error('SSSTik API Error:', error);
        throw error;
    }
}

// Fungsi utama untuk mendapatkan caption dari URL TikTok
async function getCaptionFromUrl(url) {
    // Validasi URL TikTok
    if (!url.includes('tiktok.com')) {
        throw new Error('URL tidak valid! Masukkan URL TikTok yang benar.');
    }
    
    // Coba TikWM API terlebih dahulu
    try {
        return await getCaptionFromTikWM(url);
    } catch (error) {
        console.log('TikWM failed, trying SSSTik...');
        
        // Jika gagal, coba SSSTik
        try {
            return await getCaptionFromSSSTik(url);
        } catch (error2) {
            console.log('All APIs failed, using demo data...');
            
            // Jika semua API gagal, gunakan data demo
            return {
                author: "@demo_user",
                authorName: "Demo User",
                caption: "Ini adalah data demo karena API tidak tersedia. Untuk menggunakan fitur real, Anda perlu mengaktifkan API TikTok atau menggunakan server proxy. #Demo #TikTok #Test",
                likes: "10.5K",
                comments: "234",
                shares: "1.2K",
                views: "125.8K"
            };
        }
    }
}

// Fungsi untuk menampilkan hasil
function displayResults(data) {
    const resultSection = document.getElementById('resultSection');
    const videoThumbnail = document.getElementById('videoThumbnail');
    const videoAuthor = document.getElementById('videoAuthor');
    const videoStats = document.getElementById('videoStats');
    const captionText = document.getElementById('captionText');
    const hashtagsList = document.getElementById('hashtagsList');
    
    // Set video thumbnail
    if (data.thumbnail) {
        videoThumbnail.innerHTML = `<img src="${data.thumbnail}" alt="Video Thumbnail" onerror="this.parentElement.innerHTML='🎬'">`;
    } else {
        videoThumbnail.innerHTML = '🎬';
    }
    
    // Set video info
    videoAuthor.textContent = `${data.authorName} (${data.author})`;
    videoStats.textContent = `👁️ ${data.views} views • ❤️ ${data.likes} likes • 💬 ${data.comments} comments • 📤 ${data.shares} shares`;
    
    // Set caption
    captionText.textContent = data.caption;
    
    // Extract dan display hashtags
    const hashtags = extractHashtags(data.caption);
    hashtagsList.innerHTML = '';
    
    if (hashtags.length > 0) {
        hashtags.forEach(tag => {
            const hashtagElement = document.createElement('span');
            hashtagElement.className = 'hashtag';
            hashtagElement.textContent = tag;
            hashtagsList.appendChild(hashtagElement);
        });
    } else {
        hashtagsList.innerHTML = '<p style="color: #666;">Tidak ada hashtag ditemukan</p>';
    }
    
    // Show result section
    resultSection.style.display = 'block';
    
    // Scroll to result
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Fungsi untuk copy text ke clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        // Fallback method
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        } catch (err) {
            document.body.removeChild(textArea);
            return false;
        }
    }
}

// Event listener untuk tombol Get Caption
document.getElementById('getCaption').addEventListener('click', async function() {
    const urlInput = document.getElementById('tiktokUrl');
    const url = urlInput.value.trim();
    const button = this;
    
    if (!url) {
        showToast('Masukkan URL TikTok terlebih dahulu!', 'error');
        return;
    }
    
    // Set loading state
    button.classList.add('loading');
    button.disabled = true;
    
    try {
        const data = await getCaptionFromUrl(url);
        displayResults(data);
        showToast('Caption berhasil diambil! ✅', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        button.classList.remove('loading');
        button.disabled = false;
    }
});

// Event listener untuk Enter key pada input
document.getElementById('tiktokUrl').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        document.getElementById('getCaption').click();
    }
});

// Event listener untuk Copy Caption button
document.getElementById('copyCaption').addEventListener('click', async function() {
    const captionText = document.getElementById('captionText').textContent;
    const success = await copyToClipboard(captionText);
    
    if (success) {
        showToast('Caption berhasil dicopy! 📋', 'success');
        this.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            Copied!
        `;
        
        setTimeout(() => {
            this.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy Caption
            `;
        }, 2000);
    } else {
        showToast('Gagal copy caption!', 'error');
    }
});

// Event listener untuk Copy Hashtags button
document.getElementById('copyHashtags').addEventListener('click', async function() {
    const captionText = document.getElementById('captionText').textContent;
    const hashtags = extractHashtags(captionText);
    const hashtagsText = hashtags.join(' ');
    
    if (hashtags.length === 0) {
        showToast('Tidak ada hashtag untuk dicopy!', 'error');
        return;
    }
    
    const success = await copyToClipboard(hashtagsText);
    
    if (success) {
        showToast('Hashtags berhasil dicopy! #️⃣', 'success');
        this.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            Copied!
        `;
        
        setTimeout(() => {
            this.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                Copy Hashtags
            `;
        }, 2000);
    } else {
        showToast('Gagal copy hashtags!', 'error');
    }
});

// Smooth scroll untuk navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Auto-focus pada input saat halaman dimuat
window.addEventListener('load', () => {
    document.getElementById('tiktokUrl').focus();
});

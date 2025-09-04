document.addEventListener('DOMContentLoaded', function() {

    // ==================================================================
    // ==  الجزء الأول: المؤثرات البصرية (النجوم وتأثير العمق)         ==
    // ==================================================================

    const starContainer = document.getElementById('twinkling-stars-container');
    if (starContainer) {
        const numStars = 250;
        for (let i = 0; i < numStars; i++) {
            let star = document.createElement('div');
            star.className = 'star';
            let size = Math.random() * 2.5 + 1;
            star.style.width = `${size}px`;
            star.style.height = `${size}px`;
            star.style.top = `${Math.random() * 100}%`;
            star.style.left = `${Math.random() * 100}%`;
            star.style.animationDuration = `${Math.random() * 5 + 3}s`;
            star.style.animationDelay = `${Math.random() * 5}s`;
            starContainer.appendChild(star);
        }
    }

    const scene = document.querySelector('.space-scene');
    if (scene) {
        document.body.addEventListener('mousemove', (e) => {
            const xAxis = (window.innerWidth / 2 - e.pageX) / 45;
            const yAxis = (window.innerHeight / 2 - e.pageY) / 45;
            scene.style.transform = `translateX(${xAxis}px) translateY(${yAxis}px)`;
        });
    }

    // ==================================================================
    // ==  الجزء الثاني: وظائف التطبيق (الأزرار، الإعدادات، الخ)      ==
    // ==================================================================

    const settingsBtn = document.getElementById('settings-btn');
    const modal = document.getElementById('settings-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const convertBtn = document.getElementById('convert-btn');
    const textInput = document.getElementById('text-input');
    const audioResult = document.getElementById('audio-result');
    const audioPlayer = document.getElementById('audio-player');
    const loader = document.getElementById('loader');
    const providerSelect = document.getElementById('tts-provider');
    const apiKeyInput = document.getElementById('api-key');
    const voiceIdInput = document.getElementById('voice-id');

    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            modal.style.display = 'flex';
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    window.addEventListener('click', (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    });

    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            const settings = {
                provider: providerSelect.value,
                apiKey: apiKeyInput.value,
                voiceId: voiceIdInput.value
            };
            localStorage.setItem('ttsSettings', JSON.stringify(settings));
            alert('تم حفظ الإعدادات بنجاح!');
            modal.style.display = 'none';
        });
    }

    const savedSettings = localStorage.getItem('ttsSettings');
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        providerSelect.value = settings.provider;
        apiKeyInput.value = settings.apiKey;
        voiceIdInput.value = settings.voiceId;
    }

    if (convertBtn) {
        convertBtn.addEventListener('click', async () => {
            const text = textInput.value.trim();
            const provider = providerSelect.value;
            const apiKey = apiKeyInput.value;
            const voiceId = voiceIdInput.value;

            if (!text) {
                alert('الرجاء إدخال نص أولاً.');
                return;
            }
            if (!apiKey || !voiceId) {
                alert('الرجاء إدخال API Key و Voice ID في الإعدادات.');
                return;
            }

            loader.style.display = 'block';
            audioResult.style.display = 'none';
            convertBtn.disabled = true;

            try {
                const serverUrl = '/generate-speech';
                const response = await fetch(serverUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        provider: provider,
                        api_key: apiKey,
                        text: text,
                        voice_id: voiceId,
                    }),
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || `خطأ في الخادم: ${response.status}`);
                }

                const blob = await response.blob();
                const audioUrl = URL.createObjectURL(blob);
                audioPlayer.src = audioUrl;
                audioResult.style.display = 'block';

            } catch (error) {
                console.error('Error:', error);
                alert(`حدث خطأ: ${error.message}`);
            } finally {
                loader.style.display = 'none';
                convertBtn.disabled = false;
            }
        });
    }
});

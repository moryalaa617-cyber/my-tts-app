import os
import json
import io
from flask import Flask, request, jsonify, send_file, render_template
from flask_cors import CORS
from google.cloud import texttospeech
from elevenlabs.client import ElevenLabs

# --- إعداد خادم فلاسك ---
# نحدد مجلدات القوالب والملفات الثابتة
app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

# --- دوال معالجة تحويل النص إلى صوت ---

def generate_google_tts(api_key_json, text, voice_id):
    """توليد الصوت باستخدام Google Cloud TTS."""
    try:
        # جوجل تحتاج إلى بيانات الاعتماد من ملف JSON
        # سنقوم بمحاكاة ذلك عن طريق كتابة المفتاح إلى ملف مؤقت
        creds_path = "google_creds.json"
        with open(creds_path, "w") as f:
            f.write(api_key_json)

        # تعيين متغير البيئة الذي يستخدمه جوجل
        os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = creds_path

        client = texttospeech.TextToSpeechClient()

        synthesis_input = texttospeech.SynthesisInput(text=text)

        voice = texttospeech.VoiceSelectionParams(
            language_code=voice_id.split('-')[0] + '-' + voice_id.split('-')[1], # e.g., "ar-XA"
            name=voice_id
        )

        audio_config = texttospeech.AudioConfig(
            audio_encoding=texttospeech.AudioEncoding.MP3
        )

        response = client.synthesize_speech(
            input=synthesis_input, voice=voice, audio_config=audio_config
        )

        # حذف ملف الاعتماد المؤقت بعد الاستخدام
        os.remove(creds_path)

        return response.audio_content

    except Exception as e:
        # في حالة حدوث خطأ، نحاول حذف الملف المؤقت أيضًا
        if os.path.exists("google_creds.json"):
            os.remove("google_creds.json")
        raise e

def generate_elevenlabs_tts(api_key, text, voice_id):
    """توليد الصوت باستخدام ElevenLabs."""
    client = ElevenLabs(api_key=api_key)
    audio = client.generate(
        text=text,
        voice=voice_id,
        model="eleven_multilingual_v2"
    )
    # ElevenLabs's generate returns a generator, we need to concatenate the chunks
    audio_bytes = b"".join(audio)
    return audio_bytes

# --- نقاط النهاية (API Endpoints) ---

@app.route('/')
def index():
    """عرض الصفحة الرئيسية للموقع."""
    return render_template('indexx.html')

@app.route('/generate-speech', methods=['POST'])
def generate_speech():
    """نقطة النهاية الرئيسية لتلقي طلبات تحويل النص إلى صوت."""
    data = request.get_json()
    provider = data.get('provider')
    api_key = data.get('api_key')
    text = data.get('text')
    voice_id = data.get('voice_id')

    if not all([provider, api_key, text, voice_id]):
        return jsonify({"error": "البيانات المرسلة ناقصة"}), 400

    try:
        if provider == 'google':
            audio_content = generate_google_tts(api_key, text, voice_id)
        elif provider == 'elevenlabs':
            audio_content = generate_elevenlabs_tts(api_key, text, voice_id)
        else:
            return jsonify({"error": "مزود الخدمة غير معروف"}), 400

        return send_file(
            io.BytesIO(audio_content),
            mimetype='audio/mpeg',
            as_attachment=False
        )

    except Exception as e:
        return jsonify({"error": f"حدث خطأ أثناء توليد الصوت: {str(e)}"}), 500

# --- تشغيل الخادم ---
if __name__ == '__main__':
    # يعمل على جميع الواجهات المتاحة، ومناسب للنشر
    app.run(host='0.0.0.0', port=5000, debug=True)

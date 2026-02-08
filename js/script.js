import { GoogleGenerativeAI } from "https://esm.run/@google/generative-ai";

// ★重要：config.js からキーを読み込む
import { GEMINI_API_KEY } from './config.js';

// 読み込んだキーを使う
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

let currentText = ""; 

$('#send').on('click', async function () {
    const term = $('#user-input').val();
    
    if (!term) {
        alert("日常の出来事を入力してください！");
        return;
    }

    $('#user-input').val('');
    $('#response').html('🤔 作戦会議中...');
    $('#voice-container').hide(); 
    window.speechSynthesis.cancel();

    // プロンプト（内容はそのまま）
    const prompt = `
        あなたはNFLのスーパーボウル中継における「熱血実況アナウンサー」と、
        伝説の「鬼ヘッドコーチ」の2役です。
        ユーザーの【日常の出来事】をアメフトの試合に例えて解説してください。

        【日常の出来事】: ${term}

        ## 出力構成とルール：
        1. 【実況アナウンサー】（短く！テンポよく！）
           - 状況をアメフトのプレーに例えて、一気にまくしたててください。
           - 読み上げが20秒以内（100文字程度）で終わるように。
           - 状況の深刻さを煽るだけでOK。

        2. 【ヘッドコーチのアドバイス】（ここを詳しく！）
           - 人生の戦略（次の一手）を具体的にアドバイスしてください。
           - アメフト用語を人生訓に変換して語ってください。
           - 200〜300文字程度で、ハードボイルドな指導者口調で。

        ## 出力フォーマット（厳守）：
        <b>【実況】</b><br>
        （実況テキスト）<br>
        <br>
        <div class="coach-box">
        <b>【ヘッドコーチの指示】</b><br>
        （コーチのアドバイス）
        </div>
    `;

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // 1. 画面には「HTMLタグ付き」で表示（太字や枠線が出る）
        $('#response').html(text);

        // 2. ★ここが修正ポイント！
        // 読み上げ用に「HTMLタグ」を全て削除する
        // .replace(/<[^>]+>/g, '') は「<...>」の形をしたものを全部消す呪文です
        let cleanText = text.replace(/<[^>]+>/g, '');
        
        // 余分な空行もついでに整理
        currentText = cleanText.trim();

        $('#voice-container').show();

    } catch (error) {
        console.error("エラー:", error);
        $('#response').text("通信エラー: " + error.message);
    }
});

// 音声機能（そのまま）
$('#speak-btn').on('click', function() {
    speak(currentText);
});

$('#stop-btn').on('click', function() {
    window.speechSynthesis.cancel();
});

// 声のリスト作成（そのまま）
let voices = [];
function populateVoiceList() {
    voices = window.speechSynthesis.getVoices();
    const voiceSelect = $('#voice-select');
    voiceSelect.empty();
    const jaVoices = voices.filter(voice => voice.lang.includes('ja') || voice.lang.includes('JP'));
    
    if (jaVoices.length === 0) {
        voiceSelect.append('<option>標準音声</option>');
        return;
    }

    jaVoices.forEach((voice) => {
        const option = $('<option>').val(voice.name).text(voice.name);
        voiceSelect.append(option);
    });
}
populateVoiceList();
if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = populateVoiceList;
}

function speak(text) {
    window.speechSynthesis.cancel();
    const ut = new SpeechSynthesisUtterance(text);
    
    const selectedName = $('#voice-select').val();
    const selectedVoice = voices.find(voice => voice.name === selectedName);

    if (selectedVoice) {
        ut.voice = selectedVoice;
    }

    ut.rate = 1.2; 
    ut.pitch = 0.8; 
    ut.volume = 1.0;

    window.speechSynthesis.speak(ut);
}
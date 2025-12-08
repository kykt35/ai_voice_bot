(() => {
  function createElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function appendMessage(listEl, role, text) {
    const item = createElement("div", `chat-widget-message ${role}`);
    const bubble = createElement("div", "chat-widget-bubble");
    bubble.textContent = text;
    item.appendChild(bubble);
    listEl.appendChild(item);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function initChatWidget() {
    const root = document.getElementById("ec-voice-chatbot-root");
    if (!root) return;

    let conversationId = null;
    let voiceEnabled = true;
    let activeAudio = null;
    let activeAudioUrl = null;

    const button = createElement("button", "chat-widget-button", "💬");
    const windowEl = createElement("div", "chat-widget-window");
    windowEl.style.display = "none";

    const header = createElement("div", "chat-widget-header");
    header.appendChild(createElement("div", "", "AIチャットボット"));
    const closeBtn = createElement("button", "", "×");
    closeBtn.style.background = "transparent";
    closeBtn.style.border = "none";
    closeBtn.style.color = "#fff";
    closeBtn.style.cursor = "pointer";
    header.appendChild(closeBtn);

    const messagesEl = createElement("div", "chat-widget-messages");
    appendMessage(messagesEl, "assistant", "ご質問があれば話しかけてください！");

    const inputArea = createElement("div", "chat-widget-input-area");
    const inputRow = createElement("div", "chat-widget-input-row");
    const input = createElement("input", "chat-widget-input");
    input.type = "text";
    input.placeholder = "メッセージを入力...";

    const sendButton = createElement("button", "chat-widget-send-button", "送信");
    const micButton = createElement("button", "chat-widget-mic-button", "🎤");

    inputRow.appendChild(input);
    inputRow.appendChild(sendButton);
    inputRow.appendChild(micButton);

    const toggleRow = createElement("div", "chat-widget-toggle-row");
    const voiceLabel = createElement("label", "", "音声で再生");
    const voiceCheckbox = document.createElement("input");
    voiceCheckbox.type = "checkbox";
    voiceCheckbox.checked = true;
    voiceCheckbox.addEventListener("change", () => {
      voiceEnabled = voiceCheckbox.checked;
      if (!voiceEnabled) {
        stopPlayback();
      }
    });
    voiceLabel.prepend(voiceCheckbox);
    toggleRow.appendChild(voiceLabel);

    inputArea.appendChild(inputRow);
    inputArea.appendChild(toggleRow);

    windowEl.appendChild(header);
    windowEl.appendChild(messagesEl);
    windowEl.appendChild(inputArea);

    document.body.appendChild(button);
    document.body.appendChild(windowEl);

    button.addEventListener("click", () => {
      const visible = windowEl.style.display !== "none";
      windowEl.style.display = visible ? "none" : "flex";
    });

    closeBtn.addEventListener("click", () => {
      windowEl.style.display = "none";
    });

    function cleanupAudio() {
      if (activeAudio) {
        activeAudio.removeEventListener("ended", cleanupAudio);
        activeAudio.removeEventListener("error", cleanupAudio);
        activeAudio.pause();
        activeAudio = null;
      }
      if (activeAudioUrl) {
        URL.revokeObjectURL(activeAudioUrl);
        activeAudioUrl = null;
      }
    }

    function stopPlayback() {
      cleanupAudio();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }

    function playFallbackSpeech(text) {
      if (!voiceEnabled || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      window.speechSynthesis.speak(utter);
    }

    async function speak(text) {
      if (!voiceEnabled) {
        stopPlayback();
        return;
      }

      stopPlayback();

      try {
        const res = await fetch("/api/v1/text_to_speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text })
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const { audio_base64: audioBase64 } = await res.json();
        if (!audioBase64) {
          throw new Error("audio_base64 is missing");
        }

        const binary = Uint8Array.from(atob(audioBase64), (char) => char.charCodeAt(0));
        const blob = new Blob([binary], { type: "audio/mpeg" });
        activeAudioUrl = URL.createObjectURL(blob);
        activeAudio = new Audio(activeAudioUrl);
        activeAudio.addEventListener("ended", cleanupAudio);
        activeAudio.addEventListener("error", cleanupAudio);
        await activeAudio.play();
      } catch (error) {
        console.error("OpenAI TTS playback failed", error);
        cleanupAudio();
        playFallbackSpeech(text);
      }
    }

    async function ensureConversation() {
      if (conversationId) return conversationId;
      try {
        const res = await fetch("/api/v1/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({})
        });
        const json = await res.json();
        conversationId = json.id;
      } catch (e) {
        console.error("Failed to create conversation", e);
      }
      return conversationId;
    }

    async function sendMessage() {
      const text = input.value.trim();
      if (!text) return;

      appendMessage(messagesEl, "user", text);
      input.value = "";

      const convId = await ensureConversation();
      if (!convId) {
        appendMessage(messagesEl, "assistant", "申し訳ありません。現在チャットを開始できません。");
        return;
      }

      try {
        const res = await fetch(`/api/v1/conversations/${convId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text })
        });
        const json = await res.json();
        const assistant = json.assistant_message;
        if (assistant && assistant.content) {
          appendMessage(messagesEl, "assistant", assistant.content);
          speak(assistant.content);
        } else {
          appendMessage(messagesEl, "assistant", "応答を取得できませんでした。");
        }
      } catch (e) {
        console.error("Failed to send message", e);
        appendMessage(messagesEl, "assistant", "エラーが発生しました。時間をおいて再度お試しください。");
      }
    }

    sendButton.addEventListener("click", sendMessage);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      let isRecording = false;
      const recognition = new SpeechRecognition();
      recognition.lang = "ja-JP";
      recognition.interimResults = false;

      recognition.addEventListener("result", (event) => {
        const text = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join("");
        input.value = text;
        sendMessage();
      });

      recognition.addEventListener("end", () => {
        isRecording = false;
        micButton.classList.remove("recording");
      });

      micButton.disabled = false;
      micButton.title = "クリックして音声入力を開始/停止";

      micButton.addEventListener("click", () => {
        if (!isRecording) {
          try {
            recognition.start();
            isRecording = true;
            micButton.classList.add("recording");
          } catch (e) {
            console.error("Failed to start recognition", e);
          }
        } else {
          recognition.stop();
        }
      });
    } else {
      micButton.disabled = true;
      micButton.title = "このブラウザは音声入力に対応していません";
    }
  }

  document.addEventListener("DOMContentLoaded", initChatWidget);
})();

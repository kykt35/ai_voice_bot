import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  initialize() {
    this.conversationId = null;
    this.voiceEnabled = true;
    this.isRecording = false;
    this.activeAudio = null;
    this.activeAudioUrl = null;
    this.activeAudioEndedHandler = null;
    this.activeAudioErrorHandler = null;
    this.currentPlaybackReject = null;
    this.audioQueue = [];
    this.isProcessingQueue = false;
    this.shouldStopQueue = false;
    this.recognition = null;
  }

  connect() {
    this.element.innerHTML = "";
    this.buildWidget();
    this.setupRecognition();
  }

  disconnect() {
    this.teardownRecognition();
    this.cleanupAudio();
    this.removeListeners();
  }

  buildWidget() {
    this.chatButton = this.createElement("button", "chat-widget-button", "💬");
    this.windowEl = this.createElement("div", "chat-widget-window");
    this.windowEl.style.display = "none";

    const header = this.createElement("div", "chat-widget-header");
    header.appendChild(this.createElement("div", "", "AIチャットボット"));
    this.closeBtn = this.createElement("button", "", "×");
    this.closeBtn.style.background = "transparent";
    this.closeBtn.style.border = "none";
    this.closeBtn.style.color = "#fff";
    this.closeBtn.style.cursor = "pointer";
    header.appendChild(this.closeBtn);

    this.messagesEl = this.createElement("div", "chat-widget-messages");
    this.appendMessage("assistant", "ご質問があれば話しかけてください！");

    const inputArea = this.createElement("div", "chat-widget-input-area");
    const inputRow = this.createElement("div", "chat-widget-input-row");
    this.input = this.createElement("input", "chat-widget-input");
    this.input.type = "text";
    this.input.placeholder = "メッセージを入力...";

    this.sendButton = this.createElement("button", "chat-widget-send-button", "送信");
    this.micButton = this.createElement("button", "chat-widget-mic-button", "🎤");
    this.micButton.disabled = true;

    inputRow.appendChild(this.input);
    inputRow.appendChild(this.sendButton);
    inputRow.appendChild(this.micButton);

    const toggleRow = this.createElement("div", "chat-widget-toggle-row");
    const voiceLabel = this.createElement("label", "", "音声で再生");
    this.voiceCheckbox = document.createElement("input");
    this.voiceCheckbox.type = "checkbox";
    this.voiceCheckbox.checked = true;
    voiceLabel.prepend(this.voiceCheckbox);
    toggleRow.appendChild(voiceLabel);

    inputArea.appendChild(inputRow);
    inputArea.appendChild(toggleRow);

    this.windowEl.appendChild(header);
    this.windowEl.appendChild(this.messagesEl);
    this.windowEl.appendChild(inputArea);

    this.element.appendChild(this.chatButton);
    this.element.appendChild(this.windowEl);

    this.handleToggleButtonClick = () => {
      const visible = this.windowEl.style.display !== "none";
      this.windowEl.style.display = visible ? "none" : "flex";
    };
    this.chatButton.addEventListener("click", this.handleToggleButtonClick);

    this.handleCloseClick = () => {
      this.windowEl.style.display = "none";
    };
    this.closeBtn.addEventListener("click", this.handleCloseClick);

    this.handleSendClick = () => {
      this.sendMessage();
    };
    this.sendButton.addEventListener("click", this.handleSendClick);

    this.handleInputKeydown = (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        this.sendMessage();
      }
    };
    this.input.addEventListener("keydown", this.handleInputKeydown);

    this.handleVoiceChange = () => {
      this.voiceEnabled = this.voiceCheckbox.checked;
      if (!this.voiceEnabled) {
        this.stopPlayback();
      }
    };
    this.voiceCheckbox.addEventListener("change", this.handleVoiceChange);
  }

  removeListeners() {
    if (this.chatButton && this.handleToggleButtonClick) {
      this.chatButton.removeEventListener("click", this.handleToggleButtonClick);
    }
    if (this.closeBtn && this.handleCloseClick) {
      this.closeBtn.removeEventListener("click", this.handleCloseClick);
    }
    if (this.sendButton && this.handleSendClick) {
      this.sendButton.removeEventListener("click", this.handleSendClick);
    }
    if (this.input && this.handleInputKeydown) {
      this.input.removeEventListener("keydown", this.handleInputKeydown);
    }
    if (this.voiceCheckbox && this.handleVoiceChange) {
      this.voiceCheckbox.removeEventListener("change", this.handleVoiceChange);
    }
    if (this.micButton && this.handleMicClick) {
      this.micButton.removeEventListener("click", this.handleMicClick);
    }
  }

  createElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  appendMessage(role, text) {
    if (!this.messagesEl || !text) return;
    const item = this.createElement("div", `chat-widget-message ${role}`);
    const bubble = this.createElement("div", "chat-widget-bubble");
    bubble.textContent = text;
    item.appendChild(bubble);
    this.messagesEl.appendChild(item);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  cleanupAudio() {
    if (this.activeAudio) {
      if (this.activeAudioEndedHandler) {
        this.activeAudio.removeEventListener("ended", this.activeAudioEndedHandler);
        this.activeAudioEndedHandler = null;
      }
      if (this.activeAudioErrorHandler) {
        this.activeAudio.removeEventListener("error", this.activeAudioErrorHandler);
        this.activeAudioErrorHandler = null;
      }
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    if (this.activeAudioUrl) {
      URL.revokeObjectURL(this.activeAudioUrl);
      this.activeAudioUrl = null;
    }
  }

  stopPlayback() {
    this.audioQueue = [];
    this.shouldStopQueue = true;
    if (this.currentPlaybackReject) {
      this.currentPlaybackReject(new Error("playback interrupted"));
    }
    this.cleanupAudio();
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  playFallbackSpeech(text) {
    if (!this.voiceEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";
    window.speechSynthesis.speak(utterance);
  }

  async speak(text) {
    if (!this.voiceEnabled) {
      this.stopPlayback();
      return;
    }

    const segments = this.splitTextForSpeech(text);
    if (!segments.length) return;

    this.audioQueue.push(...segments);
    this.processAudioQueue();
  }

  splitTextForSpeech(text) {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (!normalized) {
      return [];
    }

    const matches = normalized.match(/[^。！？!?\.]+[。！？!?\.]?/g);
    return matches
      ? matches.map((segment) => segment.trim()).filter(Boolean)
      : [normalized];
  }

  async processAudioQueue() {
    if (this.isProcessingQueue || !this.audioQueue.length) {
      return;
    }

    this.isProcessingQueue = true;
    this.shouldStopQueue = false;

    while (this.voiceEnabled && !this.shouldStopQueue && this.audioQueue.length) {
      const segment = this.audioQueue.shift();
      if (!segment) {
        continue;
      }

      try {
        await this.playSpeechSegment(segment);
      } catch (error) {
        if (this.shouldStopQueue) {
          break;
        }
        console.error("OpenAI TTS playback failed", error);
        this.cleanupAudio();
        this.playFallbackSpeech(segment);
      }
    }

    this.isProcessingQueue = false;
    this.shouldStopQueue = false;
  }

  async playSpeechSegment(text) {
    if (!this.voiceEnabled || this.shouldStopQueue) {
      throw new Error("playback interrupted");
    }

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
    this.activeAudioUrl = URL.createObjectURL(blob);
    this.activeAudio = new Audio(this.activeAudioUrl);
    await this.playActiveAudio();
    this.cleanupAudio();
  }

  playActiveAudio() {
    if (!this.activeAudio) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      let onEnded;
      let onError;

      const teardown = () => {
        if (this.activeAudio) {
          if (onEnded) {
            this.activeAudio.removeEventListener("ended", onEnded);
          }
          if (onError) {
            this.activeAudio.removeEventListener("error", onError);
          }
        }
        this.activeAudioEndedHandler = null;
        this.activeAudioErrorHandler = null;
        this.currentPlaybackReject = null;
      };

      onEnded = () => {
        teardown();
        resolve();
      };

      onError = (event) => {
        teardown();
        reject(new Error(event?.message || "Audio playback failed"));
      };

      this.activeAudioEndedHandler = onEnded;
      this.activeAudioErrorHandler = onError;
      this.currentPlaybackReject = (error) => {
        teardown();
        reject(error);
      };

      this.activeAudio.addEventListener("ended", onEnded);
      this.activeAudio.addEventListener("error", onError);

      this.activeAudio.play().catch((error) => {
        this.currentPlaybackReject?.(error);
      });
    });
  }

  async ensureConversation() {
    if (this.conversationId) {
      return this.conversationId;
    }

    try {
      const res = await fetch("/api/v1/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({})
      });
      const json = await res.json();
      this.conversationId = json.id;
    } catch (error) {
      console.error("Failed to create conversation", error);
    }

    return this.conversationId;
  }

  async sendMessage() {
    if (!this.input) return;
    const text = this.input.value.trim();
    if (!text) return;

    this.appendMessage("user", text);
    this.input.value = "";

    const convId = await this.ensureConversation();
    if (!convId) {
      this.appendMessage("assistant", "申し訳ありません。現在チャットを開始できません。");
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
        this.appendMessage("assistant", assistant.content);
        this.speak(assistant.content);
      } else {
        this.appendMessage("assistant", "応答を取得できませんでした。");
      }
    } catch (error) {
      console.error("Failed to send message", error);
      this.appendMessage("assistant", "エラーが発生しました。時間をおいて再度お試しください。");
    }
  }

  setupRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.micButton.disabled = true;
      this.micButton.title = "このブラウザは音声入力に対応していません";
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = "ja-JP";
    this.recognition.interimResults = false;

    this.handleSpeechResult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join("");
      if (text) {
        this.input.value = text;
        this.sendMessage();
      }
    };

    this.handleRecognitionEnd = () => {
      this.isRecording = false;
      this.micButton.classList.remove("recording");
    };

    this.recognition.addEventListener("result", this.handleSpeechResult);
    this.recognition.addEventListener("end", this.handleRecognitionEnd);

    this.handleMicClick = () => {
      if (!this.recognition) {
        return;
      }

      if (!this.isRecording) {
        try {
          this.recognition.start();
          this.isRecording = true;
          this.micButton.classList.add("recording");
        } catch (error) {
          console.error("Failed to start recognition", error);
        }
      } else {
        this.recognition.stop();
      }
    };

    this.micButton.disabled = false;
    this.micButton.title = "クリックして音声入力を開始/停止";
    this.micButton.addEventListener("click", this.handleMicClick);
  }

  teardownRecognition() {
    if (!this.recognition) return;

    this.recognition.removeEventListener("result", this.handleSpeechResult);
    this.recognition.removeEventListener("end", this.handleRecognitionEnd);
    try {
      this.recognition.stop();
    } catch (error) {
      // ignore if recognition is not running
    }
    this.isRecording = false;
    if (this.micButton) {
      this.micButton.classList.remove("recording");
    }
    this.recognition = null;
  }
}

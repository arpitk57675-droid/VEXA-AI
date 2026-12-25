
const $ = id => document.getElementById(id);

/* SETTINGS & DATA */

let currentMode = localStorage.getItem("vexaMode") || "children";
let currentLanguage = localStorage.getItem("vexaLanguage") || "en";
let currentVoice = localStorage.getItem("vexaVoice") || "female";
let currentTheme = localStorage.getItem("vexaTheme") || "dark";

let selectedFeature = "";
let attachedFiles = [];
let libraryFiles = [];

let projects = JSON.parse(localStorage.getItem("vexaProjects") || "[]");
let savedChats = JSON.parse(localStorage.getItem("vexaSaved") || "[]");
let chatSessions = JSON.parse(localStorage.getItem("vexaChats") || "[]");

let activeChatId = null;
let isGenerating = false;
let lastResponseData = null;
let chatToDeleteId = null;


/* TRANSLATIONS */

const translations = {
  en: {
    greeting: {
      children: "Hey! Ready to explore?",
      adult: "Hello! I'm VEXA.",
      senior: "Welcome! How may I assist you?"
    },
    subtitle: "How can I help you today?",
    placeholder: "Type your message...",
    newChat: "＋ New Chat",
    chatTitle: "Chat with VEXA",
    initial: "Hi! I'm VEXA. You can ask me anything.",
    mode: {
      children: "Children Mode",
      adult: "Adult Mode",
      senior: "Senior Mode"
    }
  },

  hi: {
    greeting: {
      children: "नमस्ते! आज क्या नया सीखेंगे?",
      adult: "नमस्ते! मैं VEXA हूँ।",
      senior: "नमस्कार! मैं आपकी सहायता के लिए यहाँ हूँ।"
    },
    subtitle: "आज मैं आपकी कैसे सहायता कर सकती हूँ?",
    placeholder: "अपना संदेश लिखें...",
    newChat: "＋ नई चैट",
    chatTitle: "VEXA से बात करें",
    initial: "नमस्ते! मैं VEXA हूँ। आप मुझसे कुछ भी पूछ सकते हैं।",
    mode: {
      children: "बच्चों का मोड",
      adult: "एडल्ट मोड",
      senior: "सीनियर मोड"
    }
  },

  hinglish: {
    greeting: {
      children: "Hey! Aaj kya explore karein?",
      adult: "Hello! Main VEXA hoon.",
      senior: "Namaste! Main aapki madad ke liye hoon."
    },
    subtitle: "Aaj main aapki kaise help kar sakti hoon?",
    placeholder: "Apna message type karo...",
    newChat: "＋ New Chat",
    chatTitle: "VEXA se baat karein",
    initial: "Hi! Main VEXA hoon. Aap mujhse kuch bhi pooch sakte hain.",
    mode: {
      children: "Children Mode",
      adult: "Adult Mode",
      senior: "Senior Mode"
    }
  },

  bn: {
    greeting: {
      children: "হ্যালো! আজ কী শিখবে?",
      adult: "নমস্কার! আমি VEXA।",
      senior: "নমস্কার! আমি আপনাকে সাহায্য করতে প্রস্তুত।"
    },
    subtitle: "আজ আমি কীভাবে সাহায্য করতে পারি?",
    placeholder: "আপনার বার্তা লিখুন...",
    newChat: "＋ নতুন চ্যাট",
    chatTitle: "VEXA-এর সঙ্গে কথা বলুন",
    initial: "হ্যালো! আমি VEXA। আমাকে যেকোনো প্রশ্ন করতে পারেন।",
    mode: {
      children: "শিশু মোড",
      adult: "প্রাপ্তবয়স্ক মোড",
      senior: "সিনিয়র মোড"
    }
  }
};


/* DEMO RESPONSES */

const featureReplies = {
  study: "Study Help selected! Tell me which subject or topic you want to learn.",

  problem: "Problem Solver selected! Describe the problem and we can work through it step by step.",

  support: "I'm here to listen. You can tell me what is bothering you, and we can think through it together.",

  career: "Career Guidance selected! Tell me about your interests and what you want to explore.",

  life: "Life Advice selected! Tell me what decision or situation you would like to discuss."
};

function getDemoReply(message, feature) {
  if (feature && featureReplies[feature]) {
    return featureReplies[feature];
  }

  return "Thanks for your message! The VEXA AI interface is working in demo mode. Connect an AI backend to generate real AI responses.";
}


/* HELPER FUNCTIONS */

function makeId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7);
}

function saveChats() {
  localStorage.setItem("vexaChats", JSON.stringify(chatSessions));
}

function saveProjects() {
  localStorage.setItem("vexaProjects", JSON.stringify(projects));
}

function saveSaved() {
  localStorage.setItem("vexaSaved", JSON.stringify(savedChats));
}

function getTranslation() {
  return translations[currentLanguage] || translations.en;
}

function updateGreeting() {
  const tr = getTranslation();

  $("greeting").textContent = tr.greeting[currentMode];
  $("greetingText").textContent = tr.subtitle;
}

function updateModeDisplay() {
  const tr = getTranslation();
  $("modeDisplay").textContent = tr.mode[currentMode];
}


/* LANGUAGE */

function applyLanguage() {
  const tr = getTranslation();

  $("newChatBtn").textContent = tr.newChat;
  $("chatTitle").textContent = tr.chatTitle;
  $("userInput").placeholder = tr.placeholder;

  updateGreeting();
  updateModeDisplay();

  if (activeChatId) {
    renderMessages();
  }
}

function setLanguage(language) {
  currentLanguage = translations[language] ? language : "en";

  localStorage.setItem("vexaLanguage", currentLanguage);

  $("welcomeLanguage").value = currentLanguage;
  $("mainLanguage").value = currentLanguage;

  applyLanguage();
}


/* START APP */

function startApp(mode) {
  currentMode = mode;

  localStorage.setItem("vexaMode", mode);

  $("welcomeScreen").classList.add("hidden");
  $("app").classList.remove("hidden");

  updateGreeting();
  updateModeDisplay();

  if (!activeChatId || !chatSessions.find(c => c.id === activeChatId)) {
    createNewChat();
  } else {
    renderMessages();
  }

  showView("chat");
}

document.querySelectorAll(".age-card").forEach(button => {
  button.addEventListener("click", () => {
    startApp(button.dataset.mode);
  });
});

$("changeModeBtn").addEventListener("click", () => {
  $("app").classList.add("hidden");
  $("welcomeScreen").classList.remove("hidden");
});

$("welcomeLanguage").addEventListener("change", e => {
  setLanguage(e.target.value);
});

$("mainLanguage").addEventListener("change", e => {
  setLanguage(e.target.value);
});


/* THEME */

function applyTheme() {
  document.body.classList.toggle("light", currentTheme === "light");

  $("themeBtn").textContent =
    currentTheme === "light" ? "🌙" : "☀️";

  localStorage.setItem("vexaTheme", currentTheme);
}

$("themeBtn").addEventListener("click", () => {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme();
});


/* VOICE */

function updateVoiceButtons() {
  document.querySelectorAll(".voice-choice").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.voice === currentVoice
    );
  });
}

$("voiceBtn").addEventListener("click", () => {
  $("voiceModal").classList.remove("hidden");
  updateVoiceButtons();
});

$("closeVoiceModal").addEventListener("click", () => {
  $("voiceModal").classList.add("hidden");
});

$("voiceModal").addEventListener("click", e => {
  if (e.target === $("voiceModal")) {
    $("voiceModal").classList.add("hidden");
  }
});

document.querySelectorAll(".voice-choice").forEach(button => {
  button.addEventListener("click", () => {
    currentVoice = button.dataset.voice;

    localStorage.setItem("vexaVoice", currentVoice);

    updateVoiceButtons();
    speak("Hello! I am VEXA.");
  });
});

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(message);

  utterance.lang =
    currentLanguage === "hi" ? "hi-IN" :
    currentLanguage === "bn" ? "bn-IN" :
    "en-US";

  const voices = window.speechSynthesis.getVoices();

  const matching = voices.filter(v =>
    currentVoice === "female"
      ? /female|zira|samantha|google हिन्दी/i.test(v.name)
      : /male|david|alex|google us english/i.test(v.name)
  );

  if (matching.length) {
    utterance.voice = matching[0];
  }

  utterance.rate = currentMode === "senior" ? 0.85 : 1;

  window.speechSynthesis.speak(utterance);
}


/* CHAT DATA */

function createNewChat() {
  const chat = {
    id: makeId(),
    title: "New conversation",
    messages: [
      {
        type: "bot",
        text: getTranslation().initial
      }
    ],
    created: Date.now()
  };

  chatSessions.unshift(chat);
  activeChatId = chat.id;

  lastResponseData = null;

  saveChats();
  renderMessages();
}

function getActiveChat() {
  return chatSessions.find(chat => chat.id === activeChatId);
}

function addMessage(type, message, extra = {}) {
  const chat = getActiveChat();

  if (!chat) return;

  chat.messages.push({
    type,
    text: message,
    ...extra
  });

  if (type === "user" && chat.title === "New conversation") {
    chat.title =
      message.slice(0, 34) +
      (message.length > 34 ? "..." : "");
  }

  saveChats();
  renderMessages();
}


/* CHAT MESSAGE RENDERING */

function renderMessages() {
  const container = $("chatMessages");

  container.replaceChildren();

  const chat = getActiveChat();

  if (!chat) return;

  chat.messages.forEach((message, index) => {
    const wrapper = document.createElement("div");

    wrapper.className = "message-wrapper";

    const bubble = document.createElement("div");

    bubble.className =
      "message " +
      (message.type === "user"
        ? "user-message"
        : "bot-message");

    bubble.textContent = message.text;

    wrapper.appendChild(bubble);

    if (message.type === "bot") {
      const actions = document.createElement("div");

      actions.className = "message-actions";

      const copyButton = document.createElement("button");

      copyButton.className = "message-action-btn";
      copyButton.textContent = "📋 Copy";
      copyButton.type = "button";

      copyButton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(message.text);
          copyButton.textContent = "✓ Copied";

          setTimeout(() => {
            copyButton.textContent = "📋 Copy";
          }, 1500);
        } catch {
          alert("Copy is not available in this browser.");
        }
      });

      actions.appendChild(copyButton);

      const previousMessage = chat.messages[index - 1];

      if (
        index === chat.messages.length - 1 &&
        previousMessage &&
        previousMessage.type === "user"
      ) {
        const regenerateButton = document.createElement("button");

        regenerateButton.className = "message-action-btn";
        regenerateButton.textContent = "↻ Regenerate";
        regenerateButton.type = "button";

        regenerateButton.addEventListener("click", () => {
          regenerateResponse();
        });

        actions.appendChild(regenerateButton);
      }

      wrapper.appendChild(actions);
    }

    container.appendChild(wrapper);
  });

  requestAnimationFrame(() => {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth"
    });
  });
}


/* TYPING INDICATOR */

function showTyping() {
  const container = $("chatMessages");

  const typing = document.createElement("div");

  typing.className = "typing-indicator";
  typing.id = "vexaTyping";

  typing.innerHTML = `
    <span></span>
    <span></span>
    <span></span>
    <small>VEXA is thinking...</small>
  `;

  container.appendChild(typing);

  container.scrollTo({
    top: container.scrollHeight,
    behavior: "smooth"
  });
}

function hideTyping() {
  const typing = $("vexaTyping");

  if (typing) {
    typing.remove();
  }
}

async function generateResponse(message, feature = "") {
  if (isGenerating) return;

  isGenerating = true;

  lastResponseData = { message, feature };

  showTyping();

  try {
    const prompt = feature
      ? `The user selected ${feature} assistance. ${message}`
      : message;

   const response = await fetch("https://vexa-ai-backend.onrender.com/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    message: prompt
  })
});

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "API request failed");
    }

    addMessage("bot", data.reply);

  } catch (error) {
  console.error("VEXA Error:", error);

  addMessage(
    "bot",
    "Sorry! VEXA is temporarily unavailable. Please try again."
  );
}
 finally {
    hideTyping();
    isGenerating = false;
  }
}

/* REGENERATE RESPONSE */

async function regenerateResponse() {
  if (isGenerating || !lastResponseData) return;

  const chat = getActiveChat();
  if (!chat) return;

  const lastUserMessage = [...chat.messages]
    .reverse()
    .find(message => message.type === "user");

  if (!lastUserMessage) return;

  const previousBotMessage = chat.messages[
    chat.messages.length - 1
  ];

  if (previousBotMessage?.type === "bot") {
    chat.messages.pop();
  }

  saveChats();
  renderMessages();

  await generateResponse(
    lastResponseData.message,
    lastResponseData.feature
  );
}


/* OPEN CHAT */

function openChat(id) {
  activeChatId = id;

  lastResponseData = null;

  saveChats();
  renderMessages();
  showView("chat");
}


/* CHAT SUBMISSION */

$("chatForm").addEventListener("submit", e => {
  e.preventDefault();

  if (isGenerating) return;

  const input = $("userInput");
  const message = input.value.trim();

  if (!message && attachedFiles.length === 0) return;

  let fullMessage = message;

  if (attachedFiles.length) {
    const fileText = attachedFiles.map(f => f.name).join(", ");

    fullMessage +=
      (fullMessage ? "\n" : "") +
      "Selected files: " + fileText;
  }

  const feature = selectedFeature;

  addMessage("user", fullMessage);

  input.value = "";

  attachedFiles = [];
  renderSelectedFiles();

  selectedFeature = "";
  input.placeholder = getTranslation().placeholder;

  generateResponse(fullMessage, feature);
});


/* NEW CHAT */

$("newChatBtn").addEventListener("click", () => {
  createNewChat();

  showView("chat");
  closeSidebar();
});


/* SIDEBAR NAVIGATION */

document.querySelectorAll(".side-link").forEach(button => {
  button.addEventListener("click", () => {
    showView(button.dataset.view);
    closeSidebar();
  });
});

function showView(view) {
  $("chatView").classList.toggle("hidden", view !== "chat");

  $("workspaceView").classList.toggle(
    "hidden",
    view === "chat"
  );

  document.querySelectorAll(".side-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === view
    );
  });

  if (view !== "chat") {
    renderWorkspace(view);
  }
}

/* WORKSPACE HELPERS */

function pageHeader(title, description) {
  return `
    <div class="page-heading">
      <p class="eyebrow">VEXA WORKSPACE</p>
      <h1>${title}</h1>
      <p>${description}</p>
    </div>
  `;
}

function emptyState(message) {
  return `
    <div class="empty-state">
      ${message}
    </div>
  `;
}


/* WORKSPACE PAGES */

function renderWorkspace(view) {
  const area = $("workspaceView");

  /* HISTORY */

  if (view === "history") {
    area.innerHTML =
      pageHeader(
        "Chat History",
        "Find and continue your previous conversations."
      ) +
      `<div class="workspace-list" id="historyList"></div>`;

    const list = $("historyList");

    if (!chatSessions.length) {
      list.innerHTML = emptyState(
        "No conversations yet. Start a new chat!"
      );
    } else {
      chatSessions.forEach(chat => {
        const item = document.createElement("div");
        item.className = "list-item";

        const title = document.createElement("span");
        title.textContent = "◷  " + chat.title;

        const actions = document.createElement("div");
actions.className = "history-actions";

const open = document.createElement("button");
open.className = "secondary-btn";
open.textContent = "Open";

open.addEventListener("click", () => {
  openChat(chat.id);
});

const remove = document.createElement("button");
remove.className = "secondary-btn delete-btn";
remove.textContent = "Delete";

remove.addEventListener("click", () => {
  chatToDeleteId = chat.id;
  $("deleteChatModal").classList.remove("hidden");
});

actions.append(open, remove);
item.append(title, actions);
        list.appendChild(item);
      });
    }
  }


  /* PROJECTS */

  if (view === "projects") {
    area.innerHTML =
      pageHeader(
        "Your Projects",
        "Organise your ideas and work in one place."
      ) +
      `<div class="workspace-card">
        <h3>＋ Create a Project</h3>
        <p>Give your project a name to add it to your workspace.</p>

        <form id="projectForm">
          <input
            class="workspace-input"
            id="projectName"
            maxlength="60"
            placeholder="Enter project name"
            required
          >

          <button class="primary-btn" type="submit">
            Create Project
          </button>
        </form>
      </div>

      <div class="workspace-list" id="projectList"></div>`;

    renderProjectList();

    $("projectForm").addEventListener("submit", e => {
      e.preventDefault();

      const name = $("projectName").value.trim();

      if (!name) return;

      projects.unshift({
        id: makeId(),
        name
      });

      saveProjects();
      renderProjectList();

      $("projectName").value = "";
    });
  }


  /* LIBRARY */

  if (view === "library") {
    area.innerHTML =
      pageHeader(
        "Library",
        "See the files you have selected during this session."
      ) +
      `<div class="workspace-card">
        <div class="card-icon">📚</div>
        <h3>Your selected files</h3>
        <p>
          Files selected through the chat attachment menu
          appear here during this session.
        </p>
      </div>

      <div class="workspace-list" id="libraryList"></div>`;

    const list = $("libraryList");

    if (!libraryFiles.length) {
      list.innerHTML = emptyState(
        "No files selected in this session yet."
      );
    } else {
      libraryFiles.forEach(file => {
        const item = document.createElement("div");

        item.className = "list-item";
        item.textContent = "📄 " + file.name;

        list.appendChild(item);
      });
    }
  }


  /* EXPLORE TOOLS */

  if (view === "tools") {
    area.innerHTML =
      pageHeader(
        "Explore Tools",
        "Useful tools to support your everyday tasks."
      ) +
      `<div class="workspace-grid">

        <div class="workspace-card">
          <div class="card-icon">🧮</div>
          <h3>Calculator</h3>
          <p>Open a calculator to solve calculations.</p>
          <button class="primary-btn" id="calculatorBtn">
            Open Calculator
          </button>
        </div>

        <div class="workspace-card">
          <div class="card-icon">✍️</div>
          <h3>Writing Helper</h3>
          <p>Prepare writing tasks, drafts and ideas.</p>
          <button
            class="primary-btn"
            data-tool-prompt="Help me with a writing task."
          >
            Try in Chat
          </button>
        </div>

        <div class="workspace-card">
          <div class="card-icon">💻</div>
          <h3>Code Helper</h3>
          <p>Explore programming concepts and understand code.</p>
          <button
            class="primary-btn"
            data-tool-prompt="Help me understand a programming concept."
          >
            Try in Chat
          </button>
        </div>

        <div class="workspace-card">
          <div class="card-icon">🌐</div>
          <h3>Language Helper</h3>
          <p>Change the interface language using language settings.</p>
          <button class="primary-btn" id="languageToolBtn">
            Language Settings
          </button>
        </div>

      </div>`;

    $("calculatorBtn").addEventListener("click", () => {
      window.open(
        "https://www.google.com/search?q=calculator",
        "_blank",
        "noopener"
      );
    });

    $("languageToolBtn").addEventListener("click", () => {
      $("mainLanguage").focus();
      $("mainLanguage").click();
    });

    area.querySelectorAll("[data-tool-prompt]").forEach(button => {
      button.addEventListener("click", () => {
        $("userInput").value = button.dataset.toolPrompt;

        showView("chat");
        $("userInput").focus();
      });
    });
  }


  /* SAVED */

  if (view === "saved") {
    area.innerHTML =
      pageHeader(
        "Saved",
        "Keep conversations you want to revisit."
      ) +
      `<div class="workspace-card">
        <div class="card-icon">☆</div>
        <h3>Save current conversation</h3>
        <p>Save a copy of the conversation currently open in Chat.</p>

        <button class="primary-btn" id="saveChatBtn">
          Save Current Chat
        </button>
      </div>

      <div class="workspace-list" id="savedList"></div>`;

    $("saveChatBtn").addEventListener("click", saveCurrentChat);

    renderSavedList();
  }


  /* SETTINGS */

  if (view === "settings") {
    area.innerHTML =
      pageHeader(
        "Settings",
        "Personalise your VEXA experience."
      ) +
      `<div class="workspace-card">

        <div class="setting-row">
          <span>Appearance</span>
          <button class="secondary-btn" id="settingsThemeBtn">
            Change Theme
          </button>
        </div>

        <div class="setting-row">
          <span>Language</span>

          <select id="settingsLanguage" class="language-select">
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="hinglish">Hinglish</option>
            <option value="bn">বাংলা</option>
            <option value="ta">தமிழ்</option>
            <option value="te">తెలుగు</option>
            <option value="mr">मराठी</option>
            <option value="gu">ગુજરાતી</option>
            <option value="kn">ಕನ್ನಡ</option>
            <option value="ml">മലയാളം</option>
            <option value="pa">ਪੰਜਾਬੀ</option>
          </select>
        </div>

        <div class="setting-row">
          <span>Voice</span>
          <button class="secondary-btn" id="settingsVoiceBtn">
            Voice Settings
          </button>
        </div>

        <div class="setting-row">
          <span>Selected voice</span>
          <strong>
            ${currentVoice === "female" ? "Female" : "Male"}
          </strong>
        </div>

      </div>`;

    $("settingsLanguage").value = currentLanguage;

    $("settingsLanguage").addEventListener("change", e => {
      setLanguage(e.target.value);
    });

    $("settingsThemeBtn").addEventListener("click", () => {
      currentTheme =
        currentTheme === "dark" ? "light" : "dark";

      applyTheme();
    });

    $("settingsVoiceBtn").addEventListener("click", () => {
      $("voiceModal").classList.remove("hidden");
      updateVoiceButtons();
    });
  }


  /* PROFILE */

  if (view === "profile") {
    area.innerHTML =
      pageHeader(
        "Profile",
        "Your VEXA experience at a glance."
      ) +
      `<div class="workspace-card">

        <img
          src="assets/vexa.png"
          class="profile-avatar"
          alt="VEXA"
        >

        <h3>VEXA User</h3>
        <p>Personal workspace profile</p>

        <div class="setting-row">
          <span>Experience mode</span>
          <strong>${currentMode}</strong>
        </div>

        <div class="setting-row">
          <span>Language</span>
          <strong>${currentLanguage}</strong>
        </div>

        <div class="setting-row">
          <span>Theme</span>
          <strong>${currentTheme}</strong>
        </div>

      </div>`;
  }
}


/* PROJECT LIST */

function renderProjectList() {
  const list = $("projectList");

  if (!list) return;

  list.replaceChildren();

  if (!projects.length) {
    list.innerHTML = emptyState(
      "No projects yet. Create your first project above."
    );

    return;
  }

  projects.forEach(project => {
    const item = document.createElement("div");

    item.className = "list-item";

    const name = document.createElement("span");
    name.textContent = "▣  " + project.name;

    const remove = document.createElement("button");

    remove.className = "secondary-btn";
    remove.textContent = "Delete";

    remove.addEventListener("click", () => {
      projects = projects.filter(
        p => p.id !== project.id
      );

      saveProjects();
      renderProjectList();
    });

    item.append(name, remove);
    list.appendChild(item);
  });
}


/* SAVED CHATS */

function saveCurrentChat() {
  const chat = getActiveChat();

  if (!chat) return;

  if (savedChats.some(item => item.chatId === chat.id)) {
    alert("This conversation is already saved.");
    return;
  }

  savedChats.unshift({
    chatId: chat.id,
    title: chat.title,
    messages: [...chat.messages],
    savedAt: Date.now()
  });

  saveSaved();
  renderSavedList();

  alert("Conversation saved!");
}

function renderSavedList() {
  const list = $("savedList");

  if (!list) return;

  list.replaceChildren();

  if (!savedChats.length) {
    list.innerHTML = emptyState(
      "You have not saved any conversations yet."
    );

    return;
  }

  savedChats.forEach((saved, index) => {
    const item = document.createElement("div");

    item.className = "list-item";

    const title = document.createElement("span");
    title.textContent = "☆  " + saved.title;

    const remove = document.createElement("button");

    remove.className = "secondary-btn";
    remove.textContent = "Remove";

    remove.addEventListener("click", () => {
      savedChats.splice(index, 1);

      saveSaved();
      renderSavedList();
    });

    item.append(title, remove);
    list.appendChild(item);
  });
}


/* PLUS MENU */

$("plusBtn").addEventListener("click", () => {
  $("attachmentMenu").classList.toggle("hidden");
  $("featureMenu").classList.add("hidden");
});

$("openFeatures").addEventListener("click", () => {
  $("attachmentMenu").classList.add("hidden");
  $("featureMenu").classList.toggle("hidden");
});


/* FILE INPUTS */

const fileInputs = {
  cameraOption: "cameraInput",
  photosOption: "photosInput",
  filesOption: "filesInput"
};

Object.entries(fileInputs).forEach(([buttonId, inputId]) => {
  $(buttonId).addEventListener("click", () => {
    $(inputId).click();

    $("attachmentMenu").classList.add("hidden");
  });
});

["cameraInput", "photosInput", "filesInput"].forEach(id => {
  $(id).addEventListener("change", e => {
    const newFiles = Array.from(e.target.files || []);

    newFiles.forEach(file => {
      attachedFiles.push(file);

      if (!libraryFiles.some(f =>
        f.name === file.name &&
        f.size === file.size
      )) {
        libraryFiles.push(file);
      }
    });

    renderSelectedFiles();

    e.target.value = "";
  });
});


/* SELECTED FILES */

function renderSelectedFiles() {
  const container = $("selectedFiles");

  container.replaceChildren();

  if (!attachedFiles.length) {
    container.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");

  attachedFiles.forEach((file, index) => {
    const chip = document.createElement("span");

    chip.className = "file-chip";

    const name = document.createElement("span");
    name.textContent = "📎 " + file.name;

    const remove = document.createElement("button");

    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Remove file";

    remove.addEventListener("click", () => {
      attachedFiles.splice(index, 1);
      renderSelectedFiles();
    });

    chip.append(name, remove);

    container.appendChild(chip);
  });
}


/* FEATURE SELECTION */

document.querySelectorAll(".feature-menu [data-feature]").forEach(button => {
  button.addEventListener("click", () => {
    selectedFeature = button.dataset.feature;

    $("featureMenu").classList.add("hidden");

    $("userInput").placeholder =
      "Ask about " + selectedFeature + "...";

    $("userInput").focus();
  });
});


/* CLOSE POPUP MENUS */

document.addEventListener("click", e => {
  if (!e.target.closest(".chat-composer")) {
    $("attachmentMenu").classList.add("hidden");
    $("featureMenu").classList.add("hidden");
  }
});


/* MOBILE SIDEBAR */

$("menuToggle").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

function closeSidebar() {
  $("sidebar").classList.remove("open");
}


/* INITIAL SETTINGS */

$("welcomeLanguage").value = currentLanguage;
$("mainLanguage").value = currentLanguage;

applyTheme();
applyLanguage();
updateVoiceButtons();


/* ==============================
   VEXA AI VOICE TYPING
============================== */

const voiceTypingBtn = $("voiceTypingBtn");
const messageInput = $("userInput");

const SpeechRecognitionAPI =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;
let finalTranscript = "";

/* LANGUAGE SETTINGS */

function getVoiceLanguage() {

    const languages = {
        en: "en-IN",
        hi: "hi-IN",
        hinglish: "hi-IN",
        bn: "bn-IN",
        ta: "ta-IN",
        te: "te-IN",
        mr: "mr-IN",
        gu: "gu-IN",
        kn: "kn-IN",
        ml: "ml-IN",
        pa: "pa-IN"
    };

    return languages[currentLanguage] || "en-IN";
}

/* CHECK BROWSER SUPPORT */

if (voiceTypingBtn && messageInput) {

    if (!SpeechRecognitionAPI) {

        voiceTypingBtn.addEventListener("click", () => {
            alert(
                "Voice typing is not supported in this browser. Please try Google Chrome."
            );
        });

    } else {

        recognition = new SpeechRecognitionAPI();

        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.lang = getVoiceLanguage();

        /* START RECORDING */

        voiceTypingBtn.addEventListener("click", () => {

            if (isListening) {
                recognition.stop();
                return;
            }

            recognition.lang = getVoiceLanguage();

            finalTranscript = messageInput.value.trim();

            try {
                recognition.start();
            } catch (error) {
                console.log("Voice typing error:", error);
            }

        });

        /* RECORDING STARTED */

        recognition.onstart = () => {

            isListening = true;

            voiceTypingBtn.classList.add("listening");

            voiceTypingBtn.textContent = "⏹️";

            voiceTypingBtn.title = "Stop Voice Typing";

            voiceTypingBtn.setAttribute(
                "aria-label",
                "Stop voice typing"
            );

        };

        /* SPEECH RESULT */

        recognition.onresult = (event) => {

            let interimTranscript = "";

            for (
                let i = event.resultIndex;
                i < event.results.length;
                i++
            ) {

                const spokenText =
                    event.results[i][0].transcript.trim();

                if (event.results[i].isFinal) {

                    if (spokenText) {
                        finalTranscript +=
                            (finalTranscript ? " " : "") +
                            spokenText;
                    }

                } else {

                    interimTranscript += spokenText + " ";

                }
            }

            messageInput.value = [
                finalTranscript,
                interimTranscript.trim()
            ].filter(Boolean).join(" ");

            messageInput.dispatchEvent(
                new Event("input", { bubbles: true })
            );

        };

        /* ERROR HANDLING */

        recognition.onerror = (event) => {

            console.log(
                "Voice typing error:",
                event.error
            );

            if (event.error === "not-allowed") {
                alert(
                    "Microphone permission denied. Please allow microphone access."
                );
            }

            if (event.error === "audio-capture") {
                alert("No microphone was detected.");
            }

        };

        /* RECORDING STOPPED */

        recognition.onend = () => {

            isListening = false;

            voiceTypingBtn.classList.remove("listening");

            voiceTypingBtn.textContent = "🎙️";

            voiceTypingBtn.title = "Start Voice Typing";

            voiceTypingBtn.setAttribute(
                "aria-label",
                "Start voice typing"
            );

        };

    }
}

/* DELETE CHAT CONFIRMATION */

$("cancelDeleteBtn").addEventListener("click", () => {
  chatToDeleteId = null;
  $("deleteChatModal").classList.add("hidden");
});

$("confirmDeleteBtn").addEventListener("click", () => {
  if (!chatToDeleteId) return;

  const deletingActiveChat = chatToDeleteId === activeChatId;

  chatSessions = chatSessions.filter(
    chat => chat.id !== chatToDeleteId
  );

  if (deletingActiveChat) {
    activeChatId = null;
    lastResponseData = null;
  }

  saveChats();

  chatToDeleteId = null;
  $("deleteChatModal").classList.add("hidden");

  if (deletingActiveChat) {
    if (chatSessions.length > 0) {
      openChat(chatSessions[0].id);
    } else {
      createNewChat();
      showView("chat");
    }
  } else {
    renderWorkspace("history");
  }
});

/* CLOSE DELETE POPUP ON BACKDROP CLICK */

$("deleteChatModal").addEventListener("click", e => {
  if (e.target === $("deleteChatModal")) {
    chatToDeleteId = null;
    $("deleteChatModal").classList.add("hidden");
  }
});

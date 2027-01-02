
const $ = id => document.getElementById(id);

/* SUPABASE CONNECTION */

const SUPABASE_URL =
  "https://havzwqxzydfmbwrncmfs.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_f0MB1bEpecikSxZ1ebvq-g_9tfMQYjP";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

/* GET CURRENT USER */

async function getCurrentUser() {
  const { data, error } = await supabaseClient.auth.getUser();

  if (error) {
    console.error("User fetch error:", error.message);
    return null;
  }

  return data.user;
}


/* AUTHENTICATION SYSTEM */

let isSignUpMode = false;

function showAuthMessage(message) {
  $("authMessage").textContent = message;
}


/* GOOGLE OAUTH LOGIN */

const googleLoginBtn = $("googleLoginBtn");

if (googleLoginBtn) {
  googleLoginBtn.addEventListener("click", async () => {
    googleLoginBtn.disabled = true;
    googleLoginBtn.textContent = "Connecting to Google...";
    showAuthMessage("");

    try {
      // Keep the current app path so GitHub Pages returns to /VEXA-AI/.
      const redirectTo = new URL(
        window.location.pathname,
        window.location.origin
      ).href;

      const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account"
          }
        }
      });

      if (error) throw error;
      // Supabase redirects the browser to Google. Do not navigate manually here.
    } catch (error) {
      console.error("Google OAuth error:", error);
      showAuthMessage(error.message || "Google sign-in could not start. Please try again.");
      googleLoginBtn.disabled = false;
      googleLoginBtn.textContent = "Continue with Google";
    }
  });
}

$("authToggleBtn").addEventListener("click", () => {
  isSignUpMode = !isSignUpMode;

  $("authSubmitBtn").textContent = isSignUpMode
    ? "Sign Up"
    : "Sign In";

  $("authToggleBtn").textContent = isSignUpMode
    ? "Sign In"
    : "Sign Up";

  $("authToggleText").textContent = isSignUpMode
    ? "Already have an account?"
    : "Don't have an account?";

  showAuthMessage("");
});

$("authForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;

  $("authSubmitBtn").disabled = true;
  showAuthMessage("Please wait...");

  try {
    let result;

    if (isSignUpMode) {
      result = await supabaseClient.auth.signUp({
        email,
        password
      });
    } else {
      result = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
    }

    if (result.error) throw result.error;

    if (isSignUpMode && !result.data.session) {
      showAuthMessage("Check your email to confirm your account.");
    } else {
      showAuthMessage("Authentication successful!");
    }

  } catch (error) {
    showAuthMessage(error.message);
  } finally {
    $("authSubmitBtn").disabled = false;
  }
});

/* AUTHENTICATION SESSION CONTROL */

function showAgeSelection() {
  $("authScreen").classList.add("hidden");
  $("app").classList.add("hidden");
  $("welcomeScreen").classList.remove("hidden");
}

function showLoginScreen() {
  $("authScreen").classList.remove("hidden");
  $("welcomeScreen").classList.add("hidden");
  $("app").classList.add("hidden");
}

// Supabase restores the OAuth session after the browser returns from Google.
// This listener handles both OAuth sign-in and later sign-out events.
supabaseClient.auth.onAuthStateChange((event, session) => {
  if (session) {
    showAgeSelection();
  } else if (event === "SIGNED_OUT" || event === "INITIAL_SESSION") {
    showLoginScreen();
  }
});

async function checkLoginSession() {
  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {
      showAgeSelection();
    } else {
      showLoginScreen();
    }
  } catch (error) {
    console.error("Session check error:", error);
    showAuthMessage(error.message || "Unable to check your login session.");
    showLoginScreen();
  }
}

checkLoginSession();

/* LOGOUT SYSTEM */

const logoutBtn = $("logoutBtn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut({
      scope: "local"
    });

    if (error) alert(error.message);
  });
}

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


/* =================================
   VEXA CUSTOM DROPDOWN SYSTEM
================================= */

function initVexaDropdowns(root = document) {
  const selects = root.querySelectorAll(
    ".edit-profile-dialog select:not(.vexa-native-select)"
  );

  selects.forEach(select => {
    if (select.dataset.customReady === "true") return;

    select.dataset.customReady = "true";
    select.classList.add("vexa-native-select");

    const wrapper = document.createElement("div");
    wrapper.className = "vexa-dropdown";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "vexa-dropdown-trigger";

    const value = document.createElement("span");
    value.className = "vexa-dropdown-value";

    const arrow = document.createElement("span");
    arrow.className = "vexa-dropdown-arrow";
    arrow.textContent = "⌄";

    trigger.append(value, arrow);

    const menu = document.createElement("div");
    menu.className = "vexa-dropdown-menu";

    function updateValue() {
      const selected = select.options[select.selectedIndex];
      value.textContent = selected ? selected.textContent : "Select";
      
      menu.querySelectorAll(".vexa-dropdown-option").forEach(
        (option, index) => {
          option.classList.toggle(
            "selected",
            select.options[index] === select.options[select.selectedIndex]
          );
        }
      );
    }

    Array.from(select.options).forEach(option => {
      const item = document.createElement("button");

      item.type = "button";
      item.className = "vexa-dropdown-option";
      item.textContent = option.textContent;

      item.addEventListener("click", () => {
        select.value = option.value;

        select.dispatchEvent(
          new Event("change", { bubbles: true })
        );

        updateValue();
        wrapper.classList.remove("open");
      });

      menu.appendChild(item);
    });

    trigger.addEventListener("click", event => {
      event.stopPropagation();

      document.querySelectorAll(".vexa-dropdown.open").forEach(
        dropdown => {
          if (dropdown !== wrapper) {
            dropdown.classList.remove("open");
          }
        }
      );

      wrapper.classList.toggle("open");
    });

    select.addEventListener("change", updateValue);

    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(trigger, menu, select);

    updateValue();
  });
}

/* CLOSE DROPDOWNS ON OUTSIDE CLICK */

document.addEventListener("click", event => {
  if (!event.target.closest(".vexa-dropdown")) {
    document.querySelectorAll(".vexa-dropdown.open").forEach(
      dropdown => dropdown.classList.remove("open")
    );
  }
});

/* INITIAL DROPDOWNS */

initVexaDropdowns();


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
  initVexaDropdowns($("app"));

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

/*
  Safe lightweight Markdown renderer:
  - Supports headings, paragraphs, lists, bold, italic and inline code.
  - Supports fenced code blocks with language labels and individual Copy buttons.
  - Uses DOM text nodes rather than inserting AI output with innerHTML.
*/

function appendInlineMarkdown(parent, text) {
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index))
      );
    }

    const token = match[0];
    let element;

    if (token.startsWith("`")) {
      element = document.createElement("code");
      element.className = "vexa-inline-code";
      element.textContent = token.slice(1, -1);
    } else if (token.startsWith("**") || token.startsWith("__")) {
      element = document.createElement("strong");
      element.textContent = token.slice(2, -2);
    } else {
      element = document.createElement("em");
      element.textContent = token.slice(1, -1);
    }

    parent.appendChild(element);
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parent.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

function addCopyButton(button, textToCopy, idleLabel = "Copy code") {
  button.type = "button";
  button.className = "vexa-code-copy";
  button.textContent = idleLabel;

  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      button.textContent = "✓ Copied";
      button.classList.add("copied");

      window.setTimeout(() => {
        button.textContent = idleLabel;
        button.classList.remove("copied");
      }, 1600);
    } catch (error) {
      console.error("Clipboard copy failed:", error);
      button.textContent = "Copy unavailable";
      window.setTimeout(() => {
        button.textContent = idleLabel;
      }, 1800);
    }
  });
}

function renderAssistantContent(container, source) {
  const lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
  let paragraphLines = [];
  let listElement = null;
  let previousHeading = "";

  function flushParagraph() {
    if (!paragraphLines.length) return;

    const paragraph = document.createElement("p");
    paragraph.className = "vexa-md-paragraph";
    appendInlineMarkdown(paragraph, paragraphLines.join("\n"));
    container.appendChild(paragraph);
    paragraphLines = [];
  }

  function closeList() {
    listElement = null;
  }

  function addTextLine(line) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();

      const level = Math.min(heading[1].length + 1, 4);
      const element = document.createElement(`h${level}`);
      element.className = "vexa-md-heading";
      appendInlineMarkdown(element, heading[2]);
      container.appendChild(element);
      previousHeading = heading[2].trim();
      return;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);

    if (unordered || ordered) {
      flushParagraph();
      const tag = unordered ? "ul" : "ol";

      if (!listElement || listElement.tagName.toLowerCase() !== tag) {
        closeList();
        listElement = document.createElement(tag);
        listElement.className = "vexa-md-list";
        container.appendChild(listElement);
      }

      const item = document.createElement("li");
      appendInlineMarkdown(item, (unordered || ordered)[1]);
      listElement.appendChild(item);
      return;
    }

    closeList();

    if (!line.trim()) {
      flushParagraph();
      return;
    }

    paragraphLines.push(line);
  }

  for (let i = 0; i < lines.length; i += 1) {
    const openingFence = lines[i].match(/^\s*```([\w.+-]*)\s*$/);

    if (!openingFence) {
      addTextLine(lines[i]);
      continue;
    }

    flushParagraph();
    closeList();

    const codeLines = [];
    i += 1;

    while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
      codeLines.push(lines[i]);
      i += 1;
    }

    const codeText = codeLines.join("\n");
    const language = openingFence[1] || "code";

    const block = document.createElement("div");
    block.className = "vexa-code-block";

    const toolbar = document.createElement("div");
    toolbar.className = "vexa-code-toolbar";

    const label = document.createElement("span");
    label.className = "vexa-code-language";
    label.textContent = language.toUpperCase();

    // If the assistant puts a filename in the heading immediately above
    // a code fence, show it in the toolbar as well.
    const fileMatch = previousHeading.match(
      /(?:^|\s)([\w.-]+\.(?:html?|css|js|mjs|ts|tsx|jsx|json|py|java|cpp|c|md|txt|sql))\s*$/i
    );

    if (fileMatch) {
      const filename = document.createElement("span");
      filename.className = "vexa-code-filename";
      filename.textContent = fileMatch[1];
      toolbar.appendChild(filename);
    }

    toolbar.appendChild(label);

    const copyButton = document.createElement("button");
    addCopyButton(copyButton, codeText, "Copy code");
    toolbar.appendChild(copyButton);

    const pre = document.createElement("pre");
    pre.className = "vexa-code-pre";

    const code = document.createElement("code");
    code.className = `language-${language}`;
    code.textContent = codeText;

    pre.appendChild(code);
    block.append(toolbar, pre);
    container.appendChild(block);
    previousHeading = "";
  }

  flushParagraph();
}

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
      (message.type === "user" ? "user-message" : "bot-message");

    if (message.type === "bot") {
      renderAssistantContent(bubble, message.text);
    } else {
      bubble.textContent = message.text;
    }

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

          window.setTimeout(() => {
            copyButton.textContent = "📋 Copy";
          }, 1500);
        } catch (error) {
          console.error("Message copy failed:", error);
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

  const requestChat = getActiveChat();

  if (!requestChat) {
    console.error("VEXA Error: No active chat found.");
    return;
  }

  // Keep the chat ID fixed for this request so a reply cannot be
  // accidentally added to another chat if the user switches chats.
  const requestChatId = requestChat.id;

  // The current user message is already saved in chat.messages.
  // Send only earlier conversation messages as history; the backend
  // appends the current prompt separately, preventing duplicate messages.
  const history = requestChat.messages
    .slice(0, -1)
    .filter((item, index) =>
      item &&
      typeof item.text === "string" &&
      item.text.trim() &&
      (item.type === "user" || item.type === "bot") &&
      !(index === 0 && item.type === "bot")
    )
    .slice(-10)
    .map(item => ({
      role: item.type === "bot" ? "assistant" : "user",
      content: item.text.slice(0, 8000)
    }));

  isGenerating = true;
  lastResponseData = { message, feature, chatId: requestChatId };
  showTyping();

  try {
    const prompt = feature
      ? `The user selected ${feature} assistance. ${message}`
      : message;

    const API_BASE_URL =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? "http://localhost:3000"
        : "https://vexa-ai-backend.onrender.com";

    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: prompt,
        history
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "API request failed");
    }

    if (typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("The AI server returned an empty response.");
    }

    // Add the answer to the chat that started this request, even if
    // the user has navigated to a different chat while waiting.
    const targetChat = chatSessions.find(chat => chat.id === requestChatId);

    if (targetChat) {
      targetChat.messages.push({
        type: "bot",
        text: data.reply.trim()
      });
      saveChats();

      if (activeChatId === requestChatId) {
        renderMessages();
      }
    }

  } catch (error) {
    console.error("VEXA Error:", error);

    const targetChat = chatSessions.find(chat => chat.id === requestChatId);
    if (targetChat) {
      targetChat.messages.push({
        type: "bot",
        text: "Sorry! VEXA is temporarily unavailable. Please try again."
      });
      saveChats();

      if (activeChatId === requestChatId) {
        renderMessages();
      }
    }
  } finally {
    hideTyping();
    isGenerating = false;
  }
}

/* REGENERATE RESPONSE */

async function regenerateResponse() {
  if (isGenerating) return;

  const chat = getActiveChat();
  if (!chat) return;

  // Find the most recent user message in this chat.
  const lastUserIndex = chat.messages
    .map(message => message.type)
    .lastIndexOf("user");

  if (lastUserIndex === -1) return;

  const lastUserMessage = chat.messages[lastUserIndex];

  // Reuse the feature only when it belongs to this same chat.
  const feature =
    lastResponseData && lastResponseData.chatId === chat.id
      ? lastResponseData.feature
      : "";

  // Remove the previous assistant answer and anything after the
  // latest user message, so the request is regenerated cleanly.
  chat.messages = chat.messages.slice(0, lastUserIndex + 1);

  saveChats();
  renderMessages();

  await generateResponse(lastUserMessage.text, feature);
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

/* VEXA CUSTOM NEON DROPDOWNS */

/* VEXA CUSTOM NEON DROPDOWNS */

function setupVexaDropdowns(root) {
  const selects = root.querySelectorAll(
    ".edit-profile-dialog select"
  );

  selects.forEach(select => {
    if (select.dataset.customReady === "true") return;

    const parent = select.parentNode;

    const wrapper = document.createElement("div");
    wrapper.className = "vexa-dropdown";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "vexa-dropdown-trigger";

    const valueText = document.createElement("span");
    valueText.className = "vexa-dropdown-value";

    const arrow = document.createElement("span");
    arrow.className = "vexa-dropdown-arrow";
    arrow.textContent = "⌄";

    trigger.append(valueText, arrow);

    const menu = document.createElement("div");
    menu.className = "vexa-dropdown-menu";

    function refreshDropdown() {
      const selected = select.options[select.selectedIndex];

      valueText.textContent = selected
        ? selected.textContent
        : "Select an option";

      menu.querySelectorAll(".vexa-dropdown-option").forEach(option => {
        const active = option.dataset.value === select.value;
        option.classList.toggle("selected", active);
      });
    }

    Array.from(select.options).forEach(option => {
      const item = document.createElement("button");

      item.type = "button";
      item.className = "vexa-dropdown-option";
      item.textContent = option.textContent;
      item.dataset.value = option.value;

      item.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));

        refreshDropdown();
        wrapper.classList.remove("open");
      });

      menu.appendChild(item);
    });

    trigger.addEventListener("click", () => {
      document.querySelectorAll(".vexa-dropdown.open").forEach(other => {
        if (other !== wrapper) other.classList.remove("open");
      });

      wrapper.classList.toggle("open");
    });

    select.addEventListener("change", refreshDropdown);

    parent.insertBefore(wrapper, select);

    wrapper.append(trigger, menu, select);

    select.dataset.customReady = "true";
    select.classList.add("vexa-native-select");

    refreshDropdown();
  });

  if (!document.documentElement.dataset.vexaDropdownListener) {
    document.addEventListener("click", event => {
      if (!event.target.closest(".vexa-dropdown")) {
        document.querySelectorAll(".vexa-dropdown.open").forEach(dropdown => {
          dropdown.classList.remove("open");
        });
      }
    });

    document.documentElement.dataset.vexaDropdownListener = "true";
  }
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
      initVexaDropdowns(area);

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

      initVexaDropdowns(area);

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
      "My Profile",
      "Manage your account and personalise your VEXA experience."
    ) +

    `<div class="profile-page">

      <!-- PROFILE HERO -->

      <div class="profile-hero">

        <div class="profile-cover">
          <span class="profile-cover-glow"></span>
          <span class="profile-cover-text">VEXA AI</span>
        </div>

        <div class="profile-hero-content">

          <div class="profile-avatar-wrap">
            <img
              src="assets/vexa.png"
              class="profile-avatar"
              id="profileAvatar"
              alt="Profile avatar"
            >
            <span class="profile-online-dot"></span>
          </div>

          <div class="profile-heading">

            <div class="profile-name-line">
              <h2 id="profileName">Loading...</h2>
              <span class="profile-verified hidden" id="profileVerified">
                ✓ Verified
              </span>
            </div>

            <p id="profileEmail">Loading account...</p>

            <span class="profile-member-label">
              <span>✦</span> VEXA Member
            </span>

          </div>

          <button
            type="button"
            id="editProfileBtn"
            class="edit-profile-btn"
          >
            ✎ Edit Profile
          </button>

        </div>
      </div>


      <!-- ACCOUNT OVERVIEW -->

      <div class="profile-section-title">
        <div>
          <h3>Account Overview</h3>
          <p>Your VEXA experience at a glance.</p>
        </div>
      </div>

      <div class="profile-info-grid">

        <div class="profile-info-card">
          <span class="profile-info-icon">◉</span>
          <span class="profile-info-label">Experience Mode</span>
          <strong id="profileMode">-</strong>
        </div>

        <div class="profile-info-card">
          <span class="profile-info-icon">🌐</span>
          <span class="profile-info-label">Language</span>
          <strong id="profileLanguage">-</strong>
        </div>

        <div class="profile-info-card">
          <span class="profile-info-icon">◐</span>
          <span class="profile-info-label">Appearance</span>
          <strong id="profileTheme">-</strong>
        </div>

        <div class="profile-info-card">
          <span class="profile-info-icon">✓</span>
          <span class="profile-info-label">Account Status</span>
          <strong class="profile-active" id="profileAccountStatus">
            Loading...
          </strong>
        </div>

      </div>


      <!-- PERSONAL INFORMATION -->

      <div class="profile-section-title">
        <div>
          <h3>Personal Information</h3>
          <p>Your registered account details.</p>
        </div>
      </div>

      <div class="profile-details-card">

        <div class="profile-detail-row">
          <div>
            <span>Full Name</span>
            <strong id="profileDetailName">Loading...</strong>
          </div>
          <span>👤</span>
        </div>

        <div class="profile-detail-row">
          <div>
            <span>Email Address</span>
            <strong id="profileDetailEmail">Loading...</strong>
          </div>
          <span>✉</span>
        </div>

        <div class="profile-detail-row">
          <div>
            <span>Member Since</span>
            <strong id="profileJoined">Loading...</strong>
          </div>
          <span>📅</span>
        </div>

      </div>


      <!-- LOGOUT SECTION -->

      <div class="profile-logout-section">

        <div>
          <h3>Log out of VEXA</h3>
          <p>Sign out of your account on this device.</p>
        </div>

        <button
          id="profileLogoutBtn"
          class="profile-logout-btn"
          type="button"
        >
          ↪ Log Out
        </button>

      </div>


      <!-- EDIT PROFILE MODAL -->

      <div id="editProfileModal" class="edit-profile-modal hidden">

        <div class="edit-profile-dialog">

          <div class="edit-profile-header">
            <div>
              <span class="logout-eyebrow">PERSONALISE VEXA</span>
              <h2>Edit Your Profile</h2>
              <p>Make your VEXA experience unique.</p>
            </div>

            <button
              type="button"
              id="closeEditProfile"
              class="edit-profile-close"
            >×</button>
          </div>


          <form id="editProfileForm">

            <h3>01. Basic Information</h3>

            <div class="edit-profile-fields">

              <div class="edit-field">
                <label for="editProfileName">Full Name</label>
                <input
                  id="editProfileName"
                  type="text"
                  maxlength="60"
                  placeholder="Your full name"
                  required
                >
              </div>

              <div class="edit-field">
                <label for="editProfileUsername">Username</label>
                <input
                  id="editProfileUsername"
                  type="text"
                  maxlength="30"
                  placeholder="Choose username"
                >
              </div>

              <div class="edit-field edit-field-full">
                <label for="editProfileBio">About Me</label>
                <textarea
                  id="editProfileBio"
                  rows="3"
                  maxlength="200"
                  placeholder="Tell us about yourself"
                ></textarea>
              </div>

              <div class="edit-field edit-field-full">
                <label for="editProfileAvatar">Profile Photo URL</label>
                <input
                  id="editProfileAvatar"
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                >
              </div>

            </div>


            <h3>02. Personal Details</h3>

            <div class="edit-profile-fields">

              <div class="edit-field">
                <label for="editProfileCountry">Country</label>
                <input
                  id="editProfileCountry"
                  type="text"
                  placeholder="Your country"
                >
              </div>

              <div class="edit-field">
                <label for="editProfileOccupation">Occupation</label>
                <select id="editProfileOccupation">
                  <option value="student">Student</option>
                  <option value="professional">Professional</option>
                  <option value="business">Business</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div class="edit-field edit-field-full">
                <label for="editProfileInterests">Interests</label>
                <input
                  id="editProfileInterests"
                  type="text"
                  placeholder="Coding, Science, Art..."
                >
              </div>

            </div>


            <h3>03. VEXA Preferences</h3>

            <div class="edit-profile-fields">

              <div class="edit-field">
                <label for="editProfileLanguage">Preferred Language</label>
                <select id="editProfileLanguage">
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="hinglish">Hinglish</option>
                  <option value="bn">Bengali</option>
                </select>
              </div>

              <div class="edit-field">
                <label for="editProfileMode">Experience Mode</label>
                <select id="editProfileMode">
                  <option value="children">Children Mode</option>
                  <option value="adult">Adult Mode</option>
                  <option value="senior">Senior Mode</option>
                </select>
              </div>

              <div class="edit-field">
                <label for="editProfilePersonality">AI Personality</label>
                <select id="editProfilePersonality">
                  <option value="all-rounder">All-Rounder</option>
                  <option value="friendly">Friendly</option>
                  <option value="professional">Professional</option>
                  <option value="creative">Creative</option>
                </select>
              </div>

              <div class="edit-field">
                <label for="editProfileVoice">Voice Preference</label>
                <select id="editProfileVoice">
                  <option value="female">Female Voice</option>
                  <option value="male">Male Voice</option>
                </select>
              </div>

              <div class="edit-field edit-field-full">
                <label for="editProfileTheme">Appearance</label>
                <select id="editProfileTheme">
                  <option value="dark">Dark Theme</option>
                  <option value="light">Light Theme</option>
                </select>
              </div>

            </div>


            <h3>04. Social Profile</h3>

            <div class="edit-profile-fields">

              <div class="edit-field">
                <label for="editProfileInstagram">Instagram Username</label>
                <input
                  id="editProfileInstagram"
                  type="text"
                  placeholder="@username"
                >
              </div>

              <div class="edit-field">
                <label for="editProfileYoutube">YouTube Channel</label>
                <input
                  id="editProfileYoutube"
                  type="text"
                  placeholder="Channel name or URL"
                >
              </div>

              <div class="edit-field edit-field-full">
                <label for="editProfileWebsite">Website URL</label>
                <input
                  id="editProfileWebsite"
                  type="url"
                  placeholder="https://example.com"
                >
              </div>

            </div>

            <p
              id="editProfileMessage"
              class="edit-profile-message"
            ></p>

            <div class="edit-profile-actions">

              <button
                type="button"
                id="cancelEditProfile"
                class="logout-cancel-btn"
              >
                Cancel
              </button>

              <button
                type="submit"
                id="saveProfileBtn"
                class="logout-confirm-btn"
              >
                Save Changes →
              </button>

            </div>

          </form>
        </div>
      </div>


      <!-- LOGOUT CONFIRMATION MODAL -->

      <div id="vexaLogoutModal" class="vexa-logout-modal hidden">

        <div class="vexa-logout-backdrop"></div>

        <div class="vexa-logout-dialog">

          <div class="logout-icon-wrap">
            <span>↗</span>
          </div>

          <div class="logout-modal-heading">
            <span class="logout-eyebrow">VEXA SECURITY</span>
            <h2>Leaving so soon?</h2>
            <p>
              Are you sure you want to log out of your VEXA account?
              You can always come back.
            </p>
          </div>

          <div class="logout-modal-actions">

            <button
              type="button"
              id="cancelVexaLogout"
              class="logout-cancel-btn"
            >
              Stay Logged In
            </button>

            <button
              type="button"
              id="confirmVexaLogout"
              class="logout-confirm-btn"
            >
              Yes, Log Out <span>→</span>
            </button>

          </div>

          <div class="logout-security-note">
            <span>✦</span> Your account remains secure.
          </div>

        </div>
      </div>

    </div>`;
setupVexaDropdowns(area);

  /* PROFILE ELEMENTS */

  const editModal = $("editProfileModal");
  const editForm = $("editProfileForm");
  const editMessage = $("editProfileMessage");
  const saveButton = $("saveProfileBtn");

  const fields = {
    name: $("editProfileName"),
    username: $("editProfileUsername"),
    bio: $("editProfileBio"),
    avatar: $("editProfileAvatar"),
    country: $("editProfileCountry"),
    occupation: $("editProfileOccupation"),
    interests: $("editProfileInterests"),
    language: $("editProfileLanguage"),
    mode: $("editProfileMode"),
    personality: $("editProfilePersonality"),
    voice: $("editProfileVoice"),
    theme: $("editProfileTheme"),
    instagram: $("editProfileInstagram"),
    youtube: $("editProfileYoutube"),
    website: $("editProfileWebsite")
  };

  let profileSaving = false;


  /* PROFILE DISPLAY HELPERS */

  const modeNames = {
    children: "Children Mode",
    adult: "Adult Mode",
    senior: "Senior Mode"
  };

  const languageNames = {
    en: "English",
    hi: "Hindi",
    hinglish: "Hinglish",
    bn: "Bengali"
  };

  function updateProfileOverview() {
    $("profileMode").textContent =
      modeNames[currentMode] || currentMode;

    $("profileLanguage").textContent =
      languageNames[currentLanguage] || currentLanguage;

    $("profileTheme").textContent =
      currentTheme === "dark" ? "Dark Mode" : "Light Mode";
  }

  function setProfileAvatar(url) {
    const image = $("profileAvatar");

    image.onerror = () => {
      image.onerror = null;
      image.src = "assets/vexa.png";
    };

    image.src = url || "assets/vexa.png";
  }

  function closeEditProfileModal() {
    editModal.classList.add("hidden");
  }


  /* LOAD USER DETAILS */

  async function loadProfileDetails() {

    try {

      const user = await getCurrentUser();

      if (!user) {
        $("profileName").textContent = "User";
        $("profileEmail").textContent = "Unable to load account";
        $("profileDetailName").textContent = "Not available";
        $("profileDetailEmail").textContent = "Not available";
        $("profileJoined").textContent = "Not available";
        $("profileAccountStatus").textContent = "Unavailable";
        return;
      }

      const metadata = user.user_metadata || {};

      const name =
        metadata.full_name ||
        metadata.name ||
        user.email?.split("@")[0] ||
        "VEXA User";

      $("profileName").textContent = name;
      $("profileEmail").textContent = user.email || "Not available";

      $("profileDetailName").textContent = name;
      $("profileDetailEmail").textContent = user.email || "Not available";

      const avatar =
        metadata.avatar_url ||
        metadata.picture ||
        metadata.photo_url ||
        "";

      setProfileAvatar(avatar);

      const isVerified = Boolean(
        user.email_confirmed_at ||
        user.confirmed_at
      );

      $("profileVerified").classList.toggle(
        "hidden",
        !isVerified
      );

      $("profileAccountStatus").textContent =
        isVerified ? "Verified" : "Confirmation Pending";

      $("profileJoined").textContent = user.created_at
        ? new Date(user.created_at).toLocaleDateString(
            undefined,
            {
              day: "numeric",
              month: "long",
              year: "numeric"
            }
          )
        : "Not available";

      updateProfileOverview();

    } catch (error) {

      console.error("Profile loading error:", error);

      $("profileName").textContent = "Unable to load";
      $("profileEmail").textContent = "Please try again.";
      $("profileDetailName").textContent = "Not available";
      $("profileDetailEmail").textContent = "Not available";
      $("profileJoined").textContent = "Not available";
      $("profileAccountStatus").textContent = "Unavailable";

    }
  }

  loadProfileDetails();


  /* OPEN EDIT PROFILE */

  $("editProfileBtn").addEventListener("click", async () => {

    editModal.classList.remove("hidden");
    editMessage.textContent = "Loading profile...";

    const user = await getCurrentUser();

    if (!user) {
      editMessage.textContent = "Please sign in again.";
      return;
    }

    const metadata = user.user_metadata || {};

    fields.name.value =
      metadata.full_name ||
      metadata.name ||
      user.email?.split("@")[0] ||
      "";

    fields.username.value = metadata.username || "";
    fields.bio.value = metadata.bio || "";
    fields.avatar.value = metadata.avatar_url || "";
    fields.country.value = metadata.country || "";
    fields.occupation.value = metadata.occupation || "student";
    fields.interests.value = metadata.interests || "";

    fields.language.value =
      translations[metadata.preferred_language]
        ? metadata.preferred_language
        : currentLanguage;

    fields.mode.value =
      ["children", "adult", "senior"].includes(metadata.experience_mode)
        ? metadata.experience_mode
        : currentMode;

    fields.personality.value =
      ["all-rounder", "friendly", "professional", "creative"].includes(
        metadata.ai_personality
      )
        ? metadata.ai_personality
        : "all-rounder";

    fields.voice.value =
      ["female", "male"].includes(metadata.voice_preference)
        ? metadata.voice_preference
        : currentVoice;

    fields.theme.value =
      ["dark", "light"].includes(metadata.theme_preference)
        ? metadata.theme_preference
        : currentTheme;

    fields.instagram.value = metadata.instagram_username || "";
    fields.youtube.value = metadata.youtube_channel || "";
    fields.website.value = metadata.website_url || "";

    editMessage.textContent = "";

  });


  /* CLOSE EDIT PROFILE */

  $("closeEditProfile").addEventListener(
    "click",
    closeEditProfileModal
  );

  $("cancelEditProfile").addEventListener(
    "click",
    closeEditProfileModal
  );

  editModal.addEventListener("click", event => {
    if (event.target === editModal) {
      closeEditProfileModal();
    }
  });


  /* URL VALIDATION */

  function isValidProfileURL(value) {

    if (!value) return true;

    try {
      const url = new URL(value);

      return (
        url.protocol === "https:" ||
        url.protocol === "http:"
      );

    } catch {
      return false;
    }
  }


  /* SAVE PROFILE */

  editForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (profileSaving) return;

    const name = fields.name.value.trim();
    const avatarUrl = fields.avatar.value.trim();
    const website = fields.website.value.trim();

    if (!name) {
      editMessage.textContent = "Please enter your full name.";
      return;
    }

    if (
      !isValidProfileURL(avatarUrl) ||
      !isValidProfileURL(website)
    ) {
      editMessage.textContent =
        "Please enter valid HTTP or HTTPS URLs.";
      return;
    }

    const language = fields.language.value;
    const mode = fields.mode.value;
    const voice = fields.voice.value;
    const theme = fields.theme.value;

    if (!translations[language]) {
      editMessage.textContent = "Please select a supported language.";
      return;
    }

    if (!["children", "adult", "senior"].includes(mode)) {
      editMessage.textContent = "Please select a valid experience mode.";
      return;
    }

    if (!["female", "male"].includes(voice)) {
      editMessage.textContent = "Please select a valid voice.";
      return;
    }

    if (!["dark", "light"].includes(theme)) {
      editMessage.textContent = "Please select a valid theme.";
      return;
    }

    profileSaving = true;
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";
    editMessage.textContent = "";

    try {

      const user = await getCurrentUser();

      if (!user) {
        throw new Error("Please sign in again.");
      }

      const metadata = user.user_metadata || {};

      const updatedMetadata = {
        ...metadata,

        full_name: name,
        name: name,
        username: fields.username.value.trim(),
        bio: fields.bio.value.trim(),
        avatar_url: avatarUrl,

        country: fields.country.value.trim(),
        occupation: fields.occupation.value,
        interests: fields.interests.value.trim(),

        preferred_language: language,
        experience_mode: mode,
        ai_personality: fields.personality.value,
        voice_preference: voice,
        theme_preference: theme,

        instagram_username: fields.instagram.value.trim(),
        youtube_channel: fields.youtube.value.trim(),
        website_url: website
      };

      const { error } = await supabaseClient.auth.updateUser({
        data: updatedMetadata
      });

      if (error) throw error;


      /* UPDATE APP SETTINGS */

      currentMode = mode;
      currentLanguage = language;
      currentVoice = voice;
      currentTheme = theme;

      localStorage.setItem("vexaMode", currentMode);
      localStorage.setItem("vexaVoice", currentVoice);

      setLanguage(currentLanguage);
      applyTheme();
      updateVoiceButtons();


      /* UPDATE PROFILE DISPLAY */

      $("profileName").textContent = name;
      $("profileDetailName").textContent = name;

      $("profileEmail").textContent = user.email || "";
      $("profileDetailEmail").textContent = user.email || "";

      setProfileAvatar(
        avatarUrl ||
        metadata.picture ||
        metadata.photo_url ||
        ""
      );

      updateProfileOverview();


      /* SUCCESS */

      editMessage.textContent = "✓ Profile updated successfully!";
      saveButton.textContent = "Saved ✓";

      setTimeout(() => {
        closeEditProfileModal();
        saveButton.textContent = "Save Changes →";
      }, 1000);

    } catch (error) {

      console.error("Profile update error:", error);

      editMessage.textContent =
        error.message || "Unable to update profile.";

      saveButton.textContent = "Try Again";

    } finally {

      profileSaving = false;
      saveButton.disabled = false;

    }

  });


  /* LOGOUT MODAL */

  const logoutModal = $("vexaLogoutModal");
  const confirmLogout = $("confirmVexaLogout");

  $("profileLogoutBtn").addEventListener("click", () => {

    logoutModal.classList.remove("hidden");

    requestAnimationFrame(() => {
      logoutModal.classList.add("show");
    });

  });

  function closeVexaLogoutModal() {

    logoutModal.classList.remove("show");

    setTimeout(() => {
      logoutModal.classList.add("hidden");
    }, 250);

  }

  $("cancelVexaLogout").addEventListener(
    "click",
    closeVexaLogoutModal
  );

  logoutModal.addEventListener("click", event => {

    if (
      event.target === logoutModal ||
      event.target.classList.contains("vexa-logout-backdrop")
    ) {
      closeVexaLogoutModal();
    }

  });

  confirmLogout.addEventListener("click", async () => {

    confirmLogout.disabled = true;
    confirmLogout.innerHTML = "Logging out...";

    const { error } = await supabaseClient.auth.signOut();

    if (error) {

      alert("Logout failed: " + error.message);

      confirmLogout.disabled = false;
      confirmLogout.innerHTML =
        'Yes, Log Out <span>→</span>';

    }

  });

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

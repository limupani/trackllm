const FAILURE_MESSAGE = "Something went wrong, please try again";

const form = document.getElementById("chat-form");
const input = document.getElementById("message");
const sendButton = document.getElementById("send");
const conversation = document.getElementById("conversation");
const errorBox = document.getElementById("error");

// The whole conversation is sent each time, so the model has the context (T07).
const history = [];

function addMessage(role, text) {
  const item = document.createElement("li");
  item.className = `message message-${role}`;
  const who = document.createElement("span");
  who.className = "who";
  who.textContent = role === "user" ? "You" : role === "assistant" ? "Assistant" : "";
  const body = document.createElement("p");
  body.textContent = text;
  item.append(who, body);
  conversation.append(item);
  item.scrollIntoView({ block: "end" });
  return item;
}

function setWaiting(waiting) {
  input.disabled = waiting;
  sendButton.disabled = waiting;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

async function requestReply() {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: history }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || typeof body?.reply !== "string") {
    throw new Error(body?.error?.message ?? FAILURE_MESSAGE);
  }
  return body.reply;
}

async function send() {
  const text = input.value;
  if (text.trim() === "") return; // FR-053: never send an empty message

  errorBox.hidden = true;
  history.push({ role: "user", content: text });
  const userItem = addMessage("user", text);
  input.value = "";
  setWaiting(true);
  const thinking = addMessage("thinking", "Thinking…");

  try {
    const reply = await requestReply();
    history.push({ role: "assistant", content: reply });
    addMessage("assistant", reply);
  } catch (error) {
    // Undo the failed turn and give the text back, so the user can simply retry.
    history.pop();
    userItem.remove();
    input.value = text;
    showError(error.message || FAILURE_MESSAGE);
  } finally {
    thinking.remove();
    setWaiting(false);
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  send();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    send();
  }
});

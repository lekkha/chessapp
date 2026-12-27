import { type DBSchema, openDB } from "idb";
import type { ChatReply } from "@/shared/chatApi";
import { addExchange, type Chat } from "./chat";

const DATABASE_NAME = "chessmate";
/** Raise this, and convert the saved chats, whenever the form of `Chat` changes. */
const DATABASE_VERSION = 1;
const DRAFT_KEY = "draft";

/** The unsent text in the message box. */
export interface Draft {
  text: string;
  /** Still true after a refresh if the page closed before the answer arrived. */
  wasSent: boolean;
}

interface ChatDatabase extends DBSchema {
  chats: { key: string; value: Chat };
  drafts: { key: string; value: Draft };
}

export type ChatStorage = Awaited<ReturnType<typeof openChatStorage>>;

/**
 * Saves chats in this browser only (H1). Any function can fail, for example when storage is full.
 * Each one reads and writes in one step, so two open tabs cannot overwrite each other's messages.
 */
export async function openChatStorage() {
  const database = await openDB<ChatDatabase>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(newDatabase) {
      newDatabase.createObjectStore("chats", { keyPath: "id" });
      newDatabase.createObjectStore("drafts");
    },
    /** Without this, an old open tab would leave a new tab blank when the version goes up. */
    blocking(_currentVersion, _blockedVersion, event) {
      (event.target as IDBDatabase).close();
    },
  });

  return {
    /** Newest first. */
    async loadChats(): Promise<Chat[]> {
      const chats = await database.getAll("chats");
      return chats.sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime());
    },

    loadDraft: (): Promise<Draft | undefined> => database.get("drafts", DRAFT_KEY),

    async saveDraft(draft: Draft): Promise<void> {
      await database.put("drafts", draft, DRAFT_KEY);
    },

    /** Gives the chat as saved, which can include messages from another tab. */
    async saveExchange(chat: Chat, question: string, reply: ChatReply): Promise<Chat> {
      const transaction = database.transaction(["chats", "drafts"], "readwrite");
      const chats = transaction.objectStore("chats");
      const drafts = transaction.objectStore("drafts");

      const savedChat = await chats.get(chat.id);
      if (!savedChat) {
        for (const otherChat of await chats.getAll()) {
          if (!otherChat.isReadOnly) await chats.put({ ...otherChat, isReadOnly: true });
        }
      }
      const updatedChat = addExchange(savedChat ?? chat, question, reply);
      await chats.put(updatedChat);

      const draft = await drafts.get(DRAFT_KEY);
      if (draft?.text.trim() === question) await drafts.delete(DRAFT_KEY);
      await transaction.done;
      return updatedChat;
    },

    async makeReadOnly(chatId: string): Promise<void> {
      const transaction = database.transaction("chats", "readwrite");
      const chat = await transaction.store.get(chatId);
      if (chat) await transaction.store.put({ ...chat, isReadOnly: true });
      await transaction.done;
    },
  };
}

export interface SavedChats {
  /** Missing when the browser cannot save anything. */
  storage?: ChatStorage;
  chats: Chat[];
  draft?: Draft;
}

/** Never fails: without storage, the user can still chat. */
export async function loadSavedChats(): Promise<SavedChats> {
  try {
    const storage = await openChatStorage();
    const [chats, draft] = await Promise.all([storage.loadChats(), storage.loadDraft()]);
    return { storage, chats, draft };
  } catch {
    return { chats: [] };
  }
}

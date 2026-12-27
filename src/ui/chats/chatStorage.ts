import { type DBSchema, openDB } from "idb";
import { addExchange, type Chat, type Exchange } from "./chat";
import { addToUsage, NO_USAGE, type Usage } from "./usage";

const DATABASE_NAME = "chessmate";
/** Raise this, and convert the saved chats, whenever the form of `Chat` changes. */
const DATABASE_VERSION = 2;
const DRAFT_KEY = "draft";
const USAGE_KEY = "usage";

/** The unsent text in the message box. */
export interface Draft {
  text: string;
  /** Still true after a refresh if the page closed before the answer arrived. */
  wasSent: boolean;
}

interface ChatDatabase extends DBSchema {
  chats: { key: string; value: Chat };
  drafts: { key: string; value: Draft };
  usage: { key: string; value: Usage };
}

export type ChatStorage = Awaited<ReturnType<typeof openChatStorage>>;

/**
 * Saves chats in this browser only (H1). Any function can fail, for example when storage is full.
 * Each one reads and writes in one step, so two open tabs cannot overwrite each other's messages.
 */
export async function openChatStorage() {
  const database = await openDB<ChatDatabase>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(newDatabase, oldVersion) {
      if (oldVersion < 1) {
        newDatabase.createObjectStore("chats", { keyPath: "id" });
        newDatabase.createObjectStore("drafts");
      }
      if (oldVersion < 2) newDatabase.createObjectStore("usage");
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

    /** Read it before each message, because another tab may have used words since. */
    async loadUsage(): Promise<Usage> {
      return (await database.get("usage", USAGE_KEY)) ?? NO_USAGE;
    },

    /** Gives the chat and usage as saved, which can include messages from another tab. */
    async saveExchange(chat: Chat, exchange: Exchange): Promise<{ chat: Chat; usage: Usage }> {
      const transaction = database.transaction(["chats", "drafts", "usage"], "readwrite");
      const chats = transaction.objectStore("chats");
      const drafts = transaction.objectStore("drafts");

      const savedChat = await chats.get(chat.id);
      if (!savedChat) {
        for (const otherChat of await chats.getAll()) {
          if (!otherChat.isReadOnly) await chats.put({ ...otherChat, isReadOnly: true });
        }
      }
      const updatedChat = addExchange(savedChat ?? chat, exchange);
      await chats.put(updatedChat);

      const draft = await drafts.get(DRAFT_KEY);
      if (draft?.text.trim() === exchange.question) await drafts.delete(DRAFT_KEY);

      const usages = transaction.objectStore("usage");
      const usage = addToUsage((await usages.get(USAGE_KEY)) ?? NO_USAGE, exchange);
      await usages.put(usage, USAGE_KEY);
      await transaction.done;
      return { chat: updatedChat, usage };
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
  usage: Usage;
}

/** Never fails: without storage, the user can still chat. */
export async function loadSavedChats(): Promise<SavedChats> {
  try {
    const storage = await openChatStorage();
    const [chats, draft, usage] = await Promise.all([
      storage.loadChats(),
      storage.loadDraft(),
      storage.loadUsage(),
    ]);
    return { storage, chats, draft, usage };
  } catch {
    return { chats: [], usage: NO_USAGE };
  }
}

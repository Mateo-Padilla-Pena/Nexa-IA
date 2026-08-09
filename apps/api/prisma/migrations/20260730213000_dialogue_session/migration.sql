-- CreateTable
CREATE TABLE "DialogueSession" (
    "conversationId" TEXT NOT NULL PRIMARY KEY,
    "stateJson" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DialogueSession_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

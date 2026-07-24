// In-memory room store. Kept behind a small interface (get/save/delete/has)
// so a Redis-backed implementation can drop in later without touching any
// game logic — only this file (and its instantiation in socket.js) would change.

const rooms = new Map();

export const memoryStore = {
  async getRoom(code) {
    return rooms.get(code) ?? null;
  },
  async saveRoom(room) {
    rooms.set(room.code, room);
    return room;
  },
  async deleteRoom(code) {
    rooms.delete(code);
  },
  async hasRoom(code) {
    return rooms.has(code);
  },
  // Debug/ops helper, not used by game logic.
  async _allCodes() {
    return [...rooms.keys()];
  },
};

/** Create an isolated in-memory Chrome bookmarks API for unit tests.
 * @returns {{chrome: {bookmarks: {getChildren: (parentId: string) => Promise<object[]>, create: (details: object) => Promise<object>, removeTree: (id: string) => Promise<void>, update: (id: string, changes: object) => Promise<object>}}, mockBookmarks: object[], addMockFolder: (parentId: string, title: string) => object, addMockBookmark: (parentId: string, title: string, url: string, index?: number) => object, reset: () => void}}
 */
export function createChromeMock() {
  const mockBookmarks = [];
  let nextId = 1;

  /** Return a parent's children in bookmark-index order.
   * @param {string} parentId - Parent folder ID.
   * @returns {object[]} Child bookmark nodes.
   */
  function childrenOf(parentId) {
    return mockBookmarks.filter((bookmark) => bookmark.parentId === parentId).sort((left, right) => left.index - right.index);
  }

  /** Insert a folder or bookmark at a parent's requested index.
   * @param {{parentId: string, title: string, url?: string, index?: number}} details - Node details.
   * @returns {object} The inserted bookmark node.
   */
  function insertNode(details) {
    const siblings = childrenOf(details.parentId);
    const index = details.index ?? siblings.length;
    for (const sibling of siblings) {
      if (sibling.index >= index) sibling.index += 1;
    }

    const node = {
      id: `mock-${nextId++}`,
      parentId: details.parentId,
      title: details.title,
      index,
    };
    if (details.url !== undefined) node.url = details.url;
    mockBookmarks.push(node);
    return node;
  }

  /** Remove a bookmark node and all descendants, then compact sibling indexes.
   * @param {string} id - Node ID to remove.
   * @returns {Promise<void>} Resolves after removal.
   */
  async function removeTree(id) {
    const target = mockBookmarks.find((bookmark) => bookmark.id === id);
    if (!target) throw new Error(`Bookmark node not found: ${id}`);

    const removedIds = new Set([id]);
    let addedDescendant;
    do {
      addedDescendant = false;
      for (const bookmark of mockBookmarks) {
        if (removedIds.has(bookmark.parentId) && !removedIds.has(bookmark.id)) {
          removedIds.add(bookmark.id);
          addedDescendant = true;
        }
      }
    } while (addedDescendant);

    for (const sibling of mockBookmarks) {
      if (sibling.parentId === target.parentId && sibling.index > target.index && !removedIds.has(sibling.id)) {
        sibling.index -= 1;
      }
    }

    for (let index = mockBookmarks.length - 1; index >= 0; index -= 1) {
      if (removedIds.has(mockBookmarks[index].id)) mockBookmarks.splice(index, 1);
    }
  }

  /** Update a bookmark node's mutable details.
   * @param {string} id - Node ID to update.
   * @param {object} changes - Properties to update.
   * @returns {Promise<object>} The updated bookmark node.
   */
  async function updateNode(id, changes) {
    const node = mockBookmarks.find((bookmark) => bookmark.id === id);
    if (!node) throw new Error(`Bookmark node not found: ${id}`);
    Object.assign(node, changes);
    return { ...node };
  }

  /** Add a folder to the in-memory bookmark tree.
   * @param {string} parentId - Parent folder ID.
   * @param {string} title - Folder title.
   * @returns {object} The inserted folder node.
   */
  function addMockFolder(parentId, title) {
    return insertNode({ parentId, title });
  }

  /** Add a bookmark to the in-memory bookmark tree.
   * @param {string} parentId - Parent folder ID.
   * @param {string} title - Bookmark title.
   * @param {string} url - Bookmark URL.
   * @param {number} [index] - Optional sibling position.
   * @returns {object} The inserted bookmark node.
   */
  function addMockBookmark(parentId, title, url, index) {
    return insertNode({ parentId, title, url, index });
  }

  /** Clear the bookmark tree and reset generated IDs.
   * @returns {void} No return value.
   */
  function reset() {
    mockBookmarks.length = 0;
    nextId = 1;
  }

  const chrome = {
    bookmarks: {
      /** Return a snapshot of direct children.
       * @param {string} parentId - Parent folder ID.
       * @returns {Promise<object[]>} Child bookmark nodes.
       */
      async getChildren(parentId) {
        return childrenOf(parentId).map((bookmark) => ({ ...bookmark }));
      },
      /** Create a folder or bookmark under a parent.
       * @param {object} details - New bookmark details.
       * @returns {Promise<object>} The inserted bookmark node.
       */
      async create(details) {
        return { ...insertNode(details) };
      },
      removeTree,
      update: updateNode,
    },
  };

  return { chrome, mockBookmarks, addMockFolder, addMockBookmark, reset };
}

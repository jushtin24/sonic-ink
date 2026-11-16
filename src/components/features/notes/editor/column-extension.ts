import { Node, mergeAttributes } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'

export interface ColumnLayoutOptions {
  HTMLAttributes: Record<string, unknown>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    columnBlock: {
      /**
       * Insert a multi-column block layout (e.g. 2 or 3 columns)
       */
      insertColumns: (cols?: number) => ReturnType
      /**
       * Add a column to the current multi-column block
       */
      addColumnBlockItem: () => ReturnType
      /**
       * Remove the entire multi-column block
       */
      deleteColumns: () => ReturnType
      /**
       * Insert a paragraph after the current multi-column block and move cursor there
       */
      exitColumns: () => ReturnType
    }
  }
}

export const ColumnItem = Node.create({
  name: 'columnItem',
  content: 'block+',
  isolating: true,
  defining: true,

  parseHTML() {
    return [
      {
        tag: 'div[data-type="column-item"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'column-item',
        class: 'tiptap-column-item',
      }),
      0,
    ]
  },
})

export const ColumnBlock = Node.create<ColumnLayoutOptions>({
  name: 'columnBlock',
  group: 'block',
  content: 'columnItem{2,4}',
  isolating: true,
  defining: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="column-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'column-block',
        class: 'tiptap-column-block',
      }),
      0,
    ]
  },

  addCommands() {
    return {
      insertColumns:
        (cols = 2) =>
        ({ commands }) => {
          const clampedCols = Math.max(2, Math.min(4, cols))
          const columnItems = Array.from({ length: clampedCols }, () => ({
            type: 'columnItem',
            content: [{ type: 'paragraph' }],
          }))

          return commands.insertContent({
            type: this.name,
            content: columnItems,
          })
        },

      addColumnBlockItem:
        () =>
        ({ state, dispatch }) => {
          const { selection } = state
          const { $from } = selection

          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d)
            if (node.type.name === 'columnBlock') {
              if (node.childCount >= 4) return false
              const insertPos = $from.end(d)
              const columnItemType = state.schema.nodes.columnItem
              const paragraphType = state.schema.nodes.paragraph
              if (!columnItemType || !paragraphType) return false

              const newCol = columnItemType.create(null, [
                paragraphType.create(),
              ])
              if (dispatch) {
                dispatch(state.tr.insert(insertPos, newCol))
              }
              return true
            }
          }
          return false
        },

      deleteColumns:
        () =>
        ({ commands }) => {
          return commands.deleteNode(this.name)
        },

      exitColumns:
        () =>
        ({ state, dispatch }) => {
          const { $from } = state.selection
          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d)
            if (node.type.name === 'columnBlock') {
              const afterPos = $from.after(d)
              const paragraphType = state.schema.nodes.paragraph
              if (!paragraphType) return false
              if (dispatch) {
                const tr = state.tr.insert(afterPos, paragraphType.create())
                const resolvedPos = tr.doc.resolve(afterPos + 1)
                tr.setSelection(TextSelection.near(resolvedPos))
                dispatch(tr.scrollIntoView())
              }
              return true
            }
          }
          return false
        },
    }
  },
})

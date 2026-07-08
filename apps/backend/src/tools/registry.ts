export const toolRegistry: any[] = [
  {
    type: 'function',
    function: {
      name: 'open_application',
      description: 'Open a desktop application or software by name (e.g., Spotify, VS Code, Calculator).',
      parameters: {
        type: 'object',
        properties: {
          appName: {
            type: 'string',
            description: 'The name of the application to open'
          }
        },
        required: ['appName']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'open_url',
      description: 'Open a website URL in the default web browser.',
      parameters: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'The full URL to open (e.g., https://github.com)'
          }
        },
        required: ['url']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file on the local file system.',
      parameters: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: 'The absolute path to the file to read'
          }
        },
        required: ['filePath']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Create or overwrite a file on the local file system with new content.',
      parameters: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: 'The absolute path where the file should be created'
          },
          content: {
            type: 'string',
            description: 'The content to write into the file'
          }
        },
        required: ['filePath', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'add_todo',
      description: 'Add a new task to the local Todo list.',
      parameters: {
        type: 'object',
        properties: {
          task: {
            type: 'string',
            description: 'The task description'
          }
        },
        required: ['task']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'save_memory',
      description: 'Save an important fact, detail, or user preference to long-term memory.',
      parameters: {
        type: 'object',
        properties: {
          fact: {
            type: 'string',
            description: 'The fact or user preference to store (e.g. "User\'s favorite language is TypeScript")'
          }
        },
        required: ['fact']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_directory',
      description: 'List the names of files and folders inside a given directory path.',
      parameters: {
        type: 'object',
        properties: {
          dirPath: {
            type: 'string',
            description: 'The absolute path to the folder to list'
          }
        },
        required: ['dirPath']
      }
    }
  }
];

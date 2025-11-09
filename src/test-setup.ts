// Chrome extension APIs mocking for Jest
global.chrome = {
  action: {
    setBadgeText: jest.fn(),
    setBadgeBackgroundColor: jest.fn(),
  },
  tabs: {
    query: jest.fn(),
    get: jest.fn(),
    create: jest.fn(),
    sendMessage: jest.fn(),
    onRemoved: {
      addListener: jest.fn(),
    },
    onUpdated: {
      addListener: jest.fn(),
    },
    onActivated: {
      addListener: jest.fn(),
    },
  },
  runtime: {
    onConnect: {
      addListener: jest.fn(),
    },
    onMessage: {
      addListener: jest.fn(),
    },
  },
} as any;

// Mock fetch globally
global.fetch = jest.fn();

// Mock console methods to avoid noise in tests
global.console.warn = jest.fn();
global.console.error = jest.fn();
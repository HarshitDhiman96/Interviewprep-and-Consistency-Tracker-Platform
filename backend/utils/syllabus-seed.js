const mongoose = require('mongoose');
const RevisionCategory = require('../models/revision-category-model');
const RevisionTopic = require('../models/revision-topic-model');
const User = require('../models/user-model');

const DEFAULT_SYLLABUS = [
  {
    seedKey: 'cat_javascript',
    name: 'JavaScript',
    description: 'Core language mechanics, functions, asynchronous execution, and advanced JS internals.',
    topics: [
      {
        title: 'Fundamentals',
        children: [
          'Variables (var, let, const)',
          'Data Types',
          'Type Coercion',
          'Operators',
          'Scope',
          'Hoisting',
          'Temporal Dead Zone',
          'Closures',
          'Execution Context',
          'Call Stack',
          'Lexical Environment',
        ],
      },
      {
        title: 'Functions',
        children: [
          'Function Declaration and Expression',
          'Arrow Functions',
          'Higher-Order Functions',
          'Callback Functions',
          'IIFE',
          'Pure Functions',
        ],
      },
      {
        title: 'Objects and Arrays',
        children: [
          'Destructuring',
          'Spread and Rest Operators',
          'Array Methods',
          'Object Methods',
          'Shallow vs Deep Copy',
          'Map, Set, WeakMap and WeakSet',
        ],
      },
      {
        title: 'Asynchronous JavaScript',
        children: [
          'Callbacks',
          'Promises',
          'Async/Await',
          'Promise Methods',
          'Event Loop',
          'Microtasks and Macrotasks',
          'setTimeout and setInterval',
        ],
      },
      {
        title: 'Advanced Concepts',
        children: [
          'this Keyword',
          'call, apply and bind',
          'Prototypes',
          'Prototypal Inheritance',
          'Classes',
          'Modules',
          'Error Handling',
          'Debouncing and Throttling',
          'Memory Management',
        ],
      },
    ],
  },
  {
    seedKey: 'cat_react',
    name: 'React.js',
    description: 'Components, hooks, rendering internals, Redux Toolkit, React Query, and routing.',
    topics: [
      {
        title: 'Fundamentals',
        children: [
          'JSX',
          'Components',
          'Props',
          'State',
          'Conditional Rendering',
          'Lists and Keys',
          'Component Composition',
        ],
      },
      {
        title: 'React Hooks',
        children: [
          'useState',
          'useEffect',
          'useRef',
          'useMemo',
          'useCallback',
          'useContext',
          'Custom Hooks',
          'Rules of Hooks',
        ],
      },
      {
        title: 'Advanced React',
        children: [
          'Component Lifecycle',
          'Controlled and Uncontrolled Components',
          'Context API',
          'React.memo',
          'Reconciliation',
          'Virtual DOM',
          'Lazy Loading',
          'Suspense',
          'Error Boundaries',
          'Performance Optimization',
        ],
      },
      {
        title: 'State Management',
        children: [
          'Redux Toolkit',
          'createSlice',
          'configureStore',
          'useSelector',
          'useDispatch',
          'Async Thunks',
          'React Query',
          'Server State vs Client State',
        ],
      },
      {
        title: 'Routing',
        children: [
          'React Router',
          'Protected Routes',
          'Nested Routes',
          'Dynamic Routing',
        ],
      },
    ],
  },
  {
    seedKey: 'cat_backend',
    name: 'Backend Development',
    description: 'Node.js runtime, Express APIs, security, authentication, and layered backend architecture.',
    topics: [
      {
        title: 'Node.js',
        children: [
          'Node.js Architecture',
          'Event Loop',
          'Modules',
          'CommonJS vs ES Modules',
          'Streams',
          'Buffers',
          'File System',
          'Event Emitters',
          'Worker Threads',
        ],
      },
      {
        title: 'Express.js',
        children: [
          'Routing',
          'Middleware',
          'Request and Response Lifecycle',
          'Error Handling',
          'REST API Design',
          'API Versioning',
          'Validation',
          'Rate Limiting',
          'Pagination',
        ],
      },
      {
        title: 'Authentication and Security',
        children: [
          'JWT',
          'Access and Refresh Tokens',
          'Cookies',
          'HTTP-only Cookies',
          'bcrypt',
          'Authentication vs Authorization',
          'RBAC',
          'CORS',
          'XSS',
          'CSRF',
          'Input Validation',
        ],
      },
      {
        title: 'Backend Architecture',
        children: [
          'MVC',
          'Controller-Service-DAO Pattern',
          'Layered Architecture',
          'Centralized Error Handling',
          'Logging',
          'Environment Variables',
          'API Testing',
          'Debugging',
        ],
      },
    ],
  },
  {
    seedKey: 'cat_databases',
    name: 'Databases',
    description: 'MongoDB document modeling & indexing alongside relational SQL querying & optimization.',
    topics: [
      {
        title: 'MongoDB',
        children: [
          'Collections and Documents',
          'Schema Design',
          'Mongoose',
          'CRUD',
          'Aggregation Pipelines',
          'Indexing',
          'Compound Indexes',
          'Population',
          'Transactions',
          'Query Optimization',
          'MongoDB Atlas',
        ],
      },
      {
        title: 'SQL',
        children: [
          'Database Fundamentals',
          'Primary and Foreign Keys',
          'Joins',
          'Group By and Having',
          'Subqueries',
          'CTEs',
          'Window Functions',
          'Indexing',
          'Transactions',
          'ACID Properties',
          'Normalization',
          'Query Optimization',
        ],
      },
    ],
  },
  {
    seedKey: 'cat_dsa',
    name: 'DSA',
    description: 'Core data structures, algorithmic patterns, complexity analysis, and problem-solving.',
    topics: [
      'Time and Space Complexity',
      'Arrays',
      'Strings',
      'Hashing',
      'Two Pointers',
      'Sliding Window',
      'Binary Search',
      'Sorting',
      'Recursion',
      'Backtracking',
      'Linked Lists',
      'Stacks',
      'Queues',
      'Trees',
      'Binary Search Trees',
      'Heaps',
      'Greedy Algorithms',
      'Graphs',
      'BFS',
      'DFS',
      'Dynamic Programming',
    ],
  },
  {
    seedKey: 'cat_cs_fundamentals',
    name: 'Computer Science Fundamentals',
    description: 'Interview essentials across OOP, DBMS, Operating Systems, and Computer Networks.',
    topics: [
      {
        title: 'OOP',
        children: [
          'Classes and Objects',
          'Encapsulation',
          'Abstraction',
          'Inheritance',
          'Polymorphism',
          'SOLID Principles',
        ],
      },
      {
        title: 'DBMS',
        children: [
          'Normalization',
          'Transactions',
          'ACID',
          'Indexing',
          'Concurrency Control',
        ],
      },
      {
        title: 'Operating Systems',
        children: [
          'Processes and Threads',
          'CPU Scheduling',
          'Deadlocks',
          'Memory Management',
          'Virtual Memory',
          'Synchronization',
        ],
      },
      {
        title: 'Computer Networks',
        children: [
          'OSI Model',
          'TCP/IP',
          'HTTP and HTTPS',
          'DNS',
          'TCP vs UDP',
          'REST',
          'WebSockets',
        ],
      },
    ],
  },
  {
    seedKey: 'cat_system_design',
    name: 'System Design and LLD',
    description: 'Object-oriented low-level design, design patterns, scalability building blocks, and case studies.',
    topics: [
      'OOP-based Design',
      'SOLID Principles',
      {
        title: 'Design Patterns',
        children: [
          'Singleton',
          'Factory',
          'Observer',
          'Strategy',
          'Adapter',
        ],
      },
      'Class Diagrams',
      'UML Basics',
      'Composition vs Inheritance',
      'Client-Server Architecture',
      'Horizontal vs Vertical Scaling',
      'Load Balancing',
      'Caching',
      'Database Replication',
      'Database Sharding',
      'Message Queues',
      'Rate Limiting',
      'Designing a URL Shortener',
      'Parking Lot Design',
      'Library Management System',
    ],
  },
  {
    seedKey: 'cat_ai_llm',
    name: 'AI and LLM Development',
    description: 'LLMs, Gemini & Groq APIs, embeddings, vector search, RAG pipelines, and LangChain agents.',
    topics: [
      'LLM Fundamentals',
      'Prompt Engineering',
      'Tokens and Context Windows',
      'Temperature and Model Parameters',
      'Gemini API',
      'Groq API',
      'Structured Outputs',
      'Function Calling / Tool Calling',
      'Embeddings',
      'Vector Databases',
      'MongoDB Atlas Vector Search',
      'RAG Architecture',
      'Document Ingestion',
      'Chunking Strategies',
      'Semantic Search',
      'Similarity Search',
      'Retrieval and Reranking',
      'Context Injection',
      'Hallucination Reduction',
      'RAG Evaluation',
      'LangChain Fundamentals',
      'Chains and Components',
      'Retrievers',
      'Memory',
      'AI Agents',
      'Tool Integration',
      'LLM Fallback Mechanisms',
      'AI Application Evaluation',
      'Cost and Latency Optimization',
    ],
  },
  {
    seedKey: 'cat_projects',
    name: 'Projects and Practical Development',
    description: 'Deep-dive understanding of Apex, Anulok, URL Shortener, Socket.IO, deployment, and tooling.',
    topics: [
      'Apex Project Architecture',
      'Apex Authentication Flow',
      'Apex Backend Architecture',
      'Apex RAG Pipeline',
      'Apex Vector Search',
      'Apex AI Coach',
      'Anulok E-commerce Architecture',
      'Anulok Authentication and RBAC',
      'Anulok Coupon Engine',
      'Anulok Admin Dashboard',
      'URL Shortener Architecture',
      'nanoid',
      'URL Redirection',
      'Socket.IO Architecture',
      'Real-Time Communication',
      'WebSocket Events',
      'Deployment',
      'Git and GitHub',
      'Docker',
      'Postman',
      'Debugging and Production Issues',
    ],
  },
];

const slugifyKey = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

async function seedRevisionLibraryForUser(userId, { forceMissing = false } = {}) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const existingCategoryCount = await RevisionCategory.countDocuments({ userId: userObjectId });

  if (!forceMissing && existingCategoryCount > 0) {
    await User.findByIdAndUpdate(userObjectId, { $set: { revisionLibrarySeeded: true } });
    return { seeded: false, categoriesAdded: 0, topicsAdded: 0 };
  }

  const existingCategories = await RevisionCategory.find({ userId: userObjectId }).lean();
  const categoryBySeedKey = new Map(
    existingCategories.filter((c) => c.seedKey).map((c) => [c.seedKey, c])
  );
  const categoryByName = new Map(
    existingCategories.map((c) => [c.name.trim().toLowerCase(), c])
  );

  const existingTopics = await RevisionTopic.find({ userId: userObjectId }).lean();
  const topicBySeedKey = new Map(
    existingTopics.filter((t) => t.seedKey).map((t) => [t.seedKey, t])
  );

  let categoriesAdded = 0;
  let topicsAdded = 0;
  const topicDocsToInsert = [];

  for (let catIndex = 0; catIndex < DEFAULT_SYLLABUS.length; catIndex += 1) {
    const catDef = DEFAULT_SYLLABUS[catIndex];
    let categoryDoc =
      categoryBySeedKey.get(catDef.seedKey) ||
      categoryByName.get(catDef.name.trim().toLowerCase());

    if (!categoryDoc) {
      categoryDoc = await RevisionCategory.create({
        userId: userObjectId,
        name: catDef.name,
        description: catDef.description,
        order: catIndex,
        seedKey: catDef.seedKey,
      });
      categoriesAdded += 1;
      categoryBySeedKey.set(catDef.seedKey, categoryDoc);
    }

    for (let topicIndex = 0; topicIndex < catDef.topics.length; topicIndex += 1) {
      const entry = catDef.topics[topicIndex];
      const title = typeof entry === 'string' ? entry : entry.title;
      const children = typeof entry === 'string' ? [] : entry.children || [];
      const parentSeedKey = `${catDef.seedKey}__${slugifyKey(title)}`;

      let parentTopic = topicBySeedKey.get(parentSeedKey);
      let parentId;

      if (!parentTopic) {
        parentId = new mongoose.Types.ObjectId();
        const doc = {
          _id: parentId,
          userId: userObjectId,
          categoryId: categoryDoc._id,
          parentTopicId: null,
          title,
          order: topicIndex,
          seedKey: parentSeedKey,
        };
        topicDocsToInsert.push(doc);
        topicBySeedKey.set(parentSeedKey, doc);
        topicsAdded += 1;
      } else {
        parentId = parentTopic._id;
      }

      for (let childIndex = 0; childIndex < children.length; childIndex += 1) {
        const childTitle = children[childIndex];
        const childSeedKey = `${parentSeedKey}__${slugifyKey(childTitle)}`;

        if (!topicBySeedKey.has(childSeedKey)) {
          const childDoc = {
            _id: new mongoose.Types.ObjectId(),
            userId: userObjectId,
            categoryId: categoryDoc._id,
            parentTopicId: parentId,
            title: childTitle,
            order: childIndex,
            seedKey: childSeedKey,
          };
          topicDocsToInsert.push(childDoc);
          topicBySeedKey.set(childSeedKey, childDoc);
          topicsAdded += 1;
        }
      }
    }
  }

  if (topicDocsToInsert.length > 0) {
    try {
      await RevisionTopic.insertMany(topicDocsToInsert, { ordered: false });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  await User.findByIdAndUpdate(userObjectId, { $set: { revisionLibrarySeeded: true } });

  return { seeded: true, categoriesAdded, topicsAdded };
}

module.exports = {
  DEFAULT_SYLLABUS,
  seedRevisionLibraryForUser,
};

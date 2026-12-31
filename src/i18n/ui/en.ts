/**
 * English UI translations. This file defines the shape of the dictionary: every other
 * locale must provide exactly the same keys (see `fa.ts`), which TypeScript enforces.
 * Keep user-facing copy here, never inside components or pages.
 */
const en = {
  site: {
    name: 'Zoldoria',
    description:
      'Zoldoria is a coherent family of focused, reliable digital tools that share one design language and engineering foundation.',
  },
  nav: {
    primary_label: 'Primary',
    home: 'Home',
    products: 'Products',
    about: 'About',
    contact: 'Contact',
    skip_to_content: 'Skip to main content',
  },
  lang: {
    switcher_label: 'Language',
  },
  theme: {
    to_dark: 'Switch to dark theme',
    to_light: 'Switch to light theme',
  },
  footer: {
    tagline: 'Focused, reliable digital tools.',
    nav_label: 'Footer',
    github: 'Zoldoria on GitHub',
    copyright: '© {year} Zoldoria',
  },
  home: {
    meta: {
      title: 'Zoldoria — Focused, reliable digital tools',
      description:
        'Zoldoria builds a coherent family of focused, reliable digital tools. Explore Zoldoria Image Tools, our upcoming online image processing toolkit.',
    },
    hero: {
      eyebrow: 'The Zoldoria ecosystem',
      title: 'Focused, reliable digital tools.',
      description:
        'Zoldoria builds a coherent family of small, dependable tools that each solve a clear problem, share one design language, and feel like one ecosystem.',
      cta_products: 'Explore products',
      cta_about: 'About Zoldoria',
    },
    products: {
      title: 'Products',
      description:
        'Every Zoldoria product with its current status. A product is only listed as available once it has actually been released.',
      cta_all: 'View all products',
    },
    principles: {
      title: 'Built on shared principles',
      description: 'The same principles shape every Zoldoria product.',
      items: {
        focused: {
          title: 'Solve a real task',
          text: 'Every feature exists for a clear user benefit, and the core workflow stays obvious.',
        },
        privacy: {
          title: 'Privacy by default',
          text: 'Avoid retaining user files or collecting personal data that is not needed.',
        },
        quality: {
          title: 'Reliable output',
          text: 'Preserve quality, communicate limitations, and fail clearly instead of silently.',
        },
        accessible: {
          title: 'Accessible and responsive',
          text: 'Keyboard support, readable contrast, and layouts that work on every screen.',
        },
      },
    },
  },
  products: {
    meta: {
      title: 'Products — Zoldoria',
      description:
        'An overview of every Zoldoria product and its current status, including Zoldoria Image Tools.',
    },
    title: 'Products',
    description: 'Every Zoldoria product with its current status.',
    count: {
      one: '{count} product',
      other: '{count} products',
    },
    empty: 'No products have been announced yet.',
  },
  product: {
    meta: {
      title: '{name} — Zoldoria',
    },
    features_title: 'Features',
    details_title: 'Details',
    status_label: 'Status',
    category_label: 'Category',
    unreleased_note:
      'This product has not been released yet. The features below describe the planned scope and may change before launch.',
    visit: 'Open {name}',
    back_to_products: 'All products',
    translation_fallback_notice:
      'This page has not been translated into your language yet, so the English version is shown.',
  },
  status: {
    label: 'Status',
    'coming-soon': 'Coming Soon',
    'in-development': 'In Development',
    available: 'Available',
    discontinued: 'Discontinued',
  },
  category: {
    image: 'Image tools',
  },
  about: {
    meta: {
      title: 'About — Zoldoria',
      description:
        'Zoldoria is a coherent family of focused, reliable digital tools. Learn about the ecosystem, its vision, and the principles behind every product.',
    },
    title: 'About Zoldoria',
    intro:
      'Zoldoria is a software ecosystem of independent products that share one brand, one design language, and one set of engineering standards. Each product is small, focused, and useful on its own, yet recognizably part of the same family.',
    vision_title: 'Our vision',
    vision:
      'Build a coherent family of focused, reliable digital tools. Each product should solve a clear user problem while sharing a recognizable experience and a maintainable technical foundation.',
    ecosystem_title: 'One ecosystem, independent products',
    ecosystem:
      'Zoldoria products start small and are validated before their scope grows. They reuse shared design foundations and engineering capabilities wherever that reduces inconsistency, while staying independent enough to evolve without coupling unrelated domains.',
    principles_title: 'Product principles',
    principles: {
      items: {
        real_task: {
          title: 'Solve a real task',
          text: 'Every feature has a clear user benefit, and the path from opening a tool to finishing the task stays short.',
        },
        privacy: {
          title: 'Privacy by default',
          text: 'Avoid retaining user files and collect no unnecessary personal data.',
        },
        reliable: {
          title: 'Reliable output',
          text: 'Preserve quality and communicate limitations and errors clearly.',
        },
        accessible: {
          title: 'Accessible and responsive',
          text: 'Support keyboard use, readable contrast, and mobile layouts.',
        },
        consistent: {
          title: 'Consistent ecosystem',
          text: 'Reuse shared UI foundations without forcing unrelated products into identical workflows.',
        },
        incremental: {
          title: 'Ship incrementally',
          text: 'Prefer a dependable MVP over premature breadth.',
        },
      },
    },
  },
  contact: {
    meta: {
      title: 'Contact — Zoldoria',
      description:
        'How to get in touch with the Zoldoria ecosystem and where product support will be published.',
    },
    title: 'Contact',
    intro:
      'Zoldoria is building its public presence alongside its first product. These are the channels available today.',
    github_title: 'Zoldoria on GitHub',
    github_text:
      'Follow the Zoldoria organization on GitHub to see public repositories and ecosystem activity.',
    products_title: 'Product support',
    products_text:
      'Support channels for each product will be published on its product page when the product becomes available.',
    more_text: 'Additional contact channels will be announced on this page.',
  },
  notFound: {
    title: 'Page not found',
    description: 'The page you are looking for does not exist or has moved.',
    go_home: 'Go to the homepage',
  },
};

/** Nested object type with `string` leaves. Other locales are typed against this. */
export type Dictionary = typeof en;

export { en };

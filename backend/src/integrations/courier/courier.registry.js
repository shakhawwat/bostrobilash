/**
 * Bostrobilash (বস্ত্রবিলাস) — Courier Provider Registry
 * Central registry of all supported couriers in Bangladesh.
 */

const COURIER_PROVIDERS = {
  pathao: {
    id: 'pathao',
    name: 'Pathao Courier',
    shortName: 'Pathao',
    tagline: 'Fast on-demand & standard delivery across Bangladesh',
    badgeClass: 'bb-badge-red',
    accentColor: '#E22424',
    authType: 'oauth2',
    isDirectApiSupported: true,
    supportedEnvironments: ['production', 'sandbox'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://api.pathao.com',
      sandbox: 'https://api-hermes.pathao.com'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: true,
      canGetStatus: true,
      canCalculatePrice: true,
      canGetStores: true,
      canCreateStore: true,
      canGetCities: true,
      canGetZones: true,
      canGetAreas: true,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'clientId',
        label: 'Client ID',
        type: 'text',
        required: true,
        placeholder: 'e.g. 12345',
        description: 'Client ID provided in your Pathao Developer / Merchant dashboard.'
      },
      {
        key: 'clientSecret',
        label: 'Client Secret',
        type: 'password',
        required: true,
        placeholder: 'Enter client secret',
        description: 'Client Secret from Pathao Developer settings.'
      },
      {
        key: 'username',
        label: 'Merchant Username / Email',
        type: 'email',
        required: true,
        placeholder: 'merchant@domain.com',
        description: 'The email address associated with your Pathao merchant account.'
      },
      {
        key: 'password',
        label: 'Merchant Password',
        type: 'password',
        required: true,
        placeholder: 'Enter merchant account password',
        description: 'Your Pathao merchant password used for OAuth token generation.'
      }
    ],
    optionalFields: [],
    settingsFields: [
      {
        key: 'defaultStoreId',
        label: 'Default Pickup Store',
        type: 'select',
        required: false,
        placeholder: 'Select a store (loaded after connection)',
        description: 'Primary warehouse / pickup location for your parcels.',
        options: []
      },
      {
        key: 'defaultItemType',
        label: 'Default Item Type',
        type: 'select',
        required: true,
        default: '2',
        options: [
          { value: '2', label: 'Parcel (Clothing / Goods)' },
          { value: '1', label: 'Document' }
        ]
      },
      {
        key: 'defaultDeliveryType',
        label: 'Default Delivery Type',
        type: 'select',
        required: true,
        default: '48',
        options: [
          { value: '48', label: 'Standard Delivery (48 hrs)' },
          { value: '12', label: 'On-Demand Delivery (12 hrs)' }
        ]
      }
    ]
  },

  steadfast: {
    id: 'steadfast',
    name: 'Steadfast Courier',
    shortName: 'Steadfast',
    tagline: 'Reliable nationwide cash-on-delivery logistics',
    badgeClass: 'bb-badge-blue',
    accentColor: '#10B981',
    authType: 'api_key',
    isDirectApiSupported: true,
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://portal.steadfast.com.bd/api/v1'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: true,
      canGetStatus: true,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: true
    },
    requiredFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'text',
        required: true,
        placeholder: 'Enter Steadfast API Key',
        description: 'Obtain from Steadfast Merchant Portal > Settings > API Settings.'
      },
      {
        key: 'secretKey',
        label: 'Secret Key',
        type: 'password',
        required: true,
        placeholder: 'Enter Steadfast Secret Key',
        description: 'Obtain from Steadfast Merchant Portal > Settings > API Settings.'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  redx: {
    id: 'redx',
    name: 'REDX Delivery',
    shortName: 'REDX',
    tagline: 'Nationwide coverage with rapid parcel pickup',
    badgeClass: 'bb-badge-red',
    accentColor: '#EF4444',
    authType: 'bearer_token',
    isDirectApiSupported: true,
    supportedEnvironments: ['production', 'sandbox'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://openapi.redx.com.bd/v1.0.0-beta',
      sandbox: 'https://sandbox.redx.com.bd/v1.0.0-beta'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: false,
      canGetStatus: true,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: true,
      canGetZones: true,
      canGetAreas: true,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'accessToken',
        label: 'API Access Token',
        type: 'password',
        required: true,
        placeholder: 'Enter REDX Bearer Access Token',
        description: 'Generate from REDX Merchant Dashboard > Developer > Access Token.'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  ecourier: {
    id: 'ecourier',
    name: 'eCourier',
    shortName: 'eCourier',
    tagline: 'Tech-enabled end-to-end delivery service in Bangladesh',
    badgeClass: 'bb-badge-purple',
    accentColor: '#8B5CF6',
    authType: 'custom_headers',
    isDirectApiSupported: true,
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://backoffice.ecourier.com.bd/api'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: false,
      canGetStatus: true,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'text',
        required: true,
        placeholder: 'eCourier API Key',
        description: 'Your eCourier Merchant API Key.'
      },
      {
        key: 'apiSecret',
        label: 'API Secret',
        type: 'password',
        required: true,
        placeholder: 'eCourier API Secret',
        description: 'Your eCourier Merchant API Secret.'
      },
      {
        key: 'userId',
        label: 'User ID',
        type: 'text',
        required: true,
        placeholder: 'eCourier User ID',
        description: 'Your eCourier registered merchant User ID.'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  paperfly: {
    id: 'paperfly',
    name: 'Paperfly Private Limited',
    shortName: 'Paperfly',
    tagline: 'Doorstep parcel delivery and logistics across all 64 districts',
    badgeClass: 'bb-badge-indigo',
    accentColor: '#3B82F6',
    authType: 'custom_headers',
    isDirectApiSupported: true,
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://api.paperfly.com.bd'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: false,
      canGetStatus: true,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'username',
        label: 'Paperfly Username',
        type: 'text',
        required: true,
        placeholder: 'Merchant username',
        description: 'Registered Paperfly merchant account username.'
      },
      {
        key: 'password',
        label: 'Paperfly Password',
        type: 'password',
        required: true,
        placeholder: 'Account password',
        description: 'Password for your Paperfly account.'
      },
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'text',
        required: true,
        placeholder: 'Paperfly API Key',
        description: 'API key provided by Paperfly Integration team.'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  carrybee: {
    id: 'carrybee',
    name: 'CarryBee Logistics',
    shortName: 'CarryBee',
    tagline: 'Fast, secure parcel delivery across Bangladesh',
    badgeClass: 'bb-badge-amber',
    accentColor: '#F59E0B',
    authType: 'bearer_token',
    isDirectApiSupported: true,
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {
      production: 'https://api.carrybee.com'
    },
    capabilities: {
      canTestConnection: true,
      canCreateOrder: true,
      canBulkOrder: false,
      canGetStatus: true,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'apiKey',
        label: 'API Key / Token',
        type: 'password',
        required: true,
        placeholder: 'Enter CarryBee API Key',
        description: 'CarryBee merchant developer API token.'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  sundarban: {
    id: 'sundarban',
    name: 'Sundarban Courier Service',
    shortName: 'Sundarban',
    tagline: 'Largest branch-based courier network in Bangladesh',
    badgeClass: 'bb-badge-green',
    accentColor: '#059669',
    authType: 'manual',
    isDirectApiSupported: false,
    pendingIntegrationReason: 'Direct automated API is pending official merchant API documentation and merchant contract from Sundarban Courier. Manual consignment management and branch tracking supported.',
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {},
    capabilities: {
      canTestConnection: false,
      canCreateOrder: false,
      canBulkOrder: false,
      canGetStatus: false,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'contactNumber',
        label: 'Branch / Merchant Contact Phone',
        type: 'text',
        required: true,
        placeholder: 'e.g. 01700000000',
        description: 'Local branch or booking counter contact number.'
      }
    ],
    optionalFields: [
      {
        key: 'branchName',
        label: 'Preferred Branch / Hub Name',
        type: 'text',
        placeholder: 'e.g. Dilkusha Main Branch',
        description: 'Branch where parcels are routinely deposited.'
      }
    ],
    settingsFields: []
  },

  sa_paribahan: {
    id: 'sa_paribahan',
    name: 'SA Paribahan Courier Service',
    shortName: 'SA Paribahan',
    tagline: 'Nationwide express parcel, cargo and conditional booking',
    badgeClass: 'bb-badge-slate',
    accentColor: '#475569',
    authType: 'manual',
    isDirectApiSupported: false,
    pendingIntegrationReason: 'Direct automated API is pending official merchant integration agreement with SA Paribahan. Manual CN / Waybill number tracking supported.',
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {},
    capabilities: {
      canTestConnection: false,
      canCreateOrder: false,
      canBulkOrder: false,
      canGetStatus: false,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'branchName',
        label: 'Origin Branch Name',
        type: 'text',
        required: true,
        placeholder: 'e.g. Kakrail Head Office Branch',
        description: 'Your nearest SA Paribahan dispatch counter.'
      }
    ],
    optionalFields: [
      {
        key: 'merchantPhone',
        label: 'Branch Contact Phone',
        type: 'text',
        placeholder: '01XXXXXXXXX'
      }
    ],
    settingsFields: []
  },

  delivery_tiger: {
    id: 'delivery_tiger',
    name: 'Delivery Tiger',
    shortName: 'Delivery Tiger',
    tagline: 'E-commerce logistics & delivery network by AjkerDeal',
    badgeClass: 'bb-badge-orange',
    accentColor: '#EA580C',
    authType: 'manual',
    isDirectApiSupported: false,
    pendingIntegrationReason: 'Direct automated API integration is currently pending official API access keys. Manual order booking supported.',
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {},
    capabilities: {
      canTestConnection: false,
      canCreateOrder: false,
      canBulkOrder: false,
      canGetStatus: false,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'merchantId',
        label: 'Merchant ID',
        type: 'text',
        required: true,
        placeholder: 'Your Delivery Tiger Merchant ID'
      }
    ],
    optionalFields: [],
    settingsFields: []
  },

  custom: {
    id: 'custom',
    name: 'Custom / Private Courier',
    shortName: 'Custom',
    tagline: 'Connect private riders, in-house delivery, or local delivery services',
    badgeClass: 'bb-badge-teal',
    accentColor: '#0D9488',
    authType: 'manual',
    isDirectApiSupported: false,
    pendingIntegrationReason: null,
    supportedEnvironments: ['production'],
    defaultEnvironment: 'production',
    apiHosts: {},
    capabilities: {
      canTestConnection: false,
      canCreateOrder: false,
      canBulkOrder: false,
      canGetStatus: false,
      canCalculatePrice: false,
      canGetStores: false,
      canCreateStore: false,
      canGetCities: false,
      canGetZones: false,
      canGetAreas: false,
      canGetBalance: false
    },
    requiredFields: [
      {
        key: 'courierName',
        label: 'Courier / Service Name',
        type: 'text',
        required: true,
        placeholder: 'e.g. Express Rider Team / Local Van Service'
      },
      {
        key: 'contactPhone',
        label: 'Contact Phone Number',
        type: 'text',
        required: true,
        placeholder: 'e.g. 01700000000'
      }
    ],
    optionalFields: [
      {
        key: 'websiteUrl',
        label: 'Tracking / Website URL Template',
        type: 'text',
        placeholder: 'https://courier.example.com/track?id={{tracking_number}}',
        description: 'Optional URL for consignment lookup. Must start with https://.'
      },
      {
        key: 'deliveryCharge',
        label: 'Standard Delivery Charge (BDT)',
        type: 'number',
        placeholder: 'e.g. 80'
      },
      {
        key: 'codFeePercentage',
        label: 'COD Charge % (if any)',
        type: 'number',
        placeholder: 'e.g. 1'
      },
      {
        key: 'notes',
        label: 'Operational Notes',
        type: 'textarea',
        placeholder: 'Pickup schedules, rider numbers, cutoff times, etc.'
      }
    ],
    settingsFields: []
  }
};

/**
 * Returns array of all provider definitions with safe frontend properties.
 */
function getAllProviders() {
  return Object.values(COURIER_PROVIDERS).map(provider => ({
    id: provider.id,
    name: provider.name,
    shortName: provider.shortName,
    tagline: provider.tagline,
    badgeClass: provider.badgeClass,
    accentColor: provider.accentColor,
    authType: provider.authType,
    isDirectApiSupported: provider.isDirectApiSupported,
    pendingIntegrationReason: provider.pendingIntegrationReason,
    supportedEnvironments: provider.supportedEnvironments,
    defaultEnvironment: provider.defaultEnvironment,
    capabilities: provider.capabilities,
    requiredFields: provider.requiredFields,
    optionalFields: provider.optionalFields,
    settingsFields: provider.settingsFields
  }));
}

/**
 * Get provider definition by ID.
 * @param {string} id
 */
function getProviderById(id) {
  return COURIER_PROVIDERS[id] || null;
}

module.exports = {
  COURIER_PROVIDERS,
  getAllProviders,
  getProviderById
};

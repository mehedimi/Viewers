window.config = () => {
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  pathParts.pop();

  const id = pathParts[1] || 'default';
  const server = window.location.origin + '/dicomweb/' + id;

  const routerBasename = pathParts.join('/')


  return {
    // 1. DISABLE THE STUDY LIST
    showStudyList: false,

    routerBasename: '/' + routerBasename,
    extensions: [],
    modes: [],
    showLoadingIndicator: true,
    investigationalUseDialog: {
      option: 'never',
    },

    // 2. MODERN DICOMWEB DATA SOURCE (WADO-RS / QIDO-RS ONLY)
    dataSources: [
      {
        friendlyName: 'Axum DICOMweb Server',
        namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
        sourceName: 'dicomweb',
        configuration: {
          name: 'AxumPACS',
          // wadoUriRoot is deliberately omitted here
          qidoRoot: server,
          wadoRoot: server,
          qidoSupportsIncludeField: true,
          imageRendering: 'wadors',
          thumbnailRendering: 'wadors',
          enableStudyLazyLoad: true,
          supportsFuzzyMatching: true,
          supportsWildcard: true,
        },
      },
    ],
    defaultDataSourceName: 'dicomweb',
    // === ADD YOUR WINDOW LEVEL PRESETS HERE ===
    customizationService: [
      {
        'cornerstone.windowLevelPresets': {
          $merge: {
            // Presets specifically targeted for CT Scans
            CT: [
              { id: 'ct-soft-tissue', description: 'Soft Tissue', window: '400', level: '40' },
              { id: 'ct-lung', description: 'Lung Mode', window: '1500', level: '-600' },
              { id: 'ct-bone', description: 'Bone Mode', window: '2500', level: '500' },
              { id: 'ct-brain', description: 'Brain Mode', window: '80', level: '40' },
              { id: 'ct-liver', description: 'Liver Mode', window: '150', level: '90' },
            ],
            // Presets targeted for MR Scans
            MR: [
              { id: 'mr-brain', description: 'Brain Default', window: '1200', level: '600' },
              { id: 'mr-spine', description: 'Spine Default', window: '1800', level: '900' },
            ],
          },
        },
      },
    ],
  };
};

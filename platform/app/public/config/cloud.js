window.config = () => {
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  pathParts.pop();

  const id = pathParts[1] || 'default';
  const server = window.location.origin + '/dicomweb/' + id;

  // STOW-RS (e.g. saving spine labels as DICOM SR) goes to the store root,
  // which is not exam-scoped. Without this the store request would go to
  // /dicomweb/<exam id>/studies, which is not served.
  const stowServer = window.location.origin + '/dicomweb';

  const routerBasename = pathParts.join('/')

  // Rebrand the browser tab
  document.title = 'Cloud Viewer';

  return {
    // 1. DISABLE THE STUDY LIST
    showStudyList: false,

    // 3. REBRAND THE VIEWER AS "CLOUD VIEWER" (header wordmark + study list)
    // Styles are inline because Tailwind does not compile classes from
    // public/config/*.js — only from src/**/*.tsx.
    whiteLabeling: {
      createLogoComponentFn: function (React) {
        return React.createElement(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              height: '28px',
              userSelect: 'none',
            },
          },
          React.createElement(
            'svg',
            {
              viewBox: '0 0 24 24',
              width: '24',
              height: '24',
              fill: '#ffffff',
              'aria-hidden': 'true',
            },
            React.createElement('path', {
              d: 'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z',
            })
          ),
          React.createElement(
            'span',
            {
              style: {
                color: '#ffffff',
                fontSize: '20px',
                fontWeight: 500,
                letterSpacing: '0.02em',
                lineHeight: 1,
                whiteSpace: 'nowrap',
              },
            },
            'Cloud Viewer'
          )
        );
      },
    },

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
          stowRoot: stowServer,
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

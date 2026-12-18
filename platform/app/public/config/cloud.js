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

  // @ohif/mode-longitudinal is the package behind the `viewer` route. Spine
  // labelling is added to it below, so the viewer link carries the Spine Label
  // tool, its right-hand panel and the tool on the default + MPR tool groups.
  const viewerMode = '@ohif/mode-longitudinal';
  const spineLabelPanel = '@mehedimi/extension-spine-label.panelModule.panelSpineLabels';
  const spineLabelTool = { toolName: 'VertebraLabel' };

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
    customizationService: {
      // `global` is applied once at start, after the extensions have
      // registered their default presets.

      // === ADD YOUR WINDOW LEVEL PRESETS HERE ===
      global: {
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

      // `mode` is applied when the named mode is entered, on top of the
      // toolbar, panels and tool groups that mode declares itself.
      mode: {
        [viewerMode]: {
          toolbarButtons: { $push: [{ $reference: 'spineLabel.toolbarButton' }] },
          // A section is replaced as a whole, so this restates the
          // MeasurementTools section of `cornerstone.toolbarSections` with the
          // Spine Label button added. Keep it in step with that list.
          toolbarSections: {
            $push: [
              {
                MeasurementTools: [
                  'Length',
                  'Bidirectional',
                  'ArrowAnnotate',
                  spineLabelTool.toolName,
                  'EllipticalROI',
                  'RectangleROI',
                  'CircleROI',
                  'PlanarFreehandROI',
                  'SplineROI',
                  'LivewireContour',
                ],
              },
            ],
          },
          toolGroupAdditions: {
            default: { $push: [{ passive: [spineLabelTool] }] },
            mpr: { $push: [{ passive: [spineLabelTool] }] },
          },
          rightPanels: { $push: [spineLabelPanel] },
        },
      },
    },
    modesConfiguration: {
      [viewerMode]: {
        // Open the Spine Labels panel as soon as a vertebra label is placed.
        activatePanelTriggers: {
          $push: [
            {
              panelId: spineLabelPanel,
              sourceServiceName: 'spineLabelService',
              sourceEvents: ['LABEL_ADDED'],
            },
          ],
        },
      },
    },
  };
};

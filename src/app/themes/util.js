import palette from './palette';

const util = {
  anchorElement: {
    position: 'relative',
  },
  buttonProgress: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: '-12px',
    marginLeft: '-12px',
  },
  deleteButton: {
    border: `1px solid ${palette.error}`,
    backgroundColor: palette.white,
    color: palette.error,
    '&:hover': {
      border: `1px solid ${palette.errorDark}`,
      color: palette.errorDark,
      backgroundColor: palette.errorLight,
    },
    // Disabled takes MUI's grey, so the red border goes too. Transparent rather
    // than none, so the button keeps its size when it's enabled
    '&.Mui-disabled': {
      border: '1px solid transparent',
    },
  },
  deleteButtonOutlined: {
    border: '1px solid #c44f65 !important',
    backgroundColor: '#ffffff !important',
    color: '#c44f65 !important',
    '&:hover': {
      backgroundColor: '#c44f6525',
      color: '#c44f65',
    },
    // MUI's own disabled outlined colours, which the red above would otherwise
    // override because it's marked important
    '&.Mui-disabled': {
      border: '1px solid rgba(0, 0, 0, 0.12) !important',
      color: 'rgba(0, 0, 0, 0.26) !important',
    },
  },
  firstColumn: {
    position: 'sticky',
    left: 0,
    boxShadow: 'inset rgb(30 36 42 / 2%) -16px 0px 16px 0px',
    backgroundColor: '#f9f9f9',
    zIndex: 1,
    overflowWrap: 'anywhere',
  },
  fullWidth: {
    gridColumnEnd: -1,
  },
  fullWidthGridRow: {
    gridColumn: '1 / -1',
  },
  iconSpacing: {
    marginLeft: '4px',
  },
  infoIcon: {
    float: 'right',
  },
  infoIconColor: {
    color: '#156dac',
  },
  linkWrap: {
    overflowWrap: 'anywhere',
  },
  pageAnchor: {
    position: 'absolute',
    top: '-125px',
  },
  noWrap: {
    whiteSpace: 'nowrap',
  },
  wordWrap: {
    wordWrap: 'break-word',
    overflowWrap: 'break-word',
  },
  srOnly: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    border: 0,
  },
  removedText: {
    fontStyle: 'italic',
  },
  oneThirdWidth: {
    width: '33%',
  },
  halfWidth: {
    width: '50%',
  },
  rotate: {
    transform: 'rotate(180deg)',
  },
  pageHeader: {
    backgroundColor: '#FFF',
    padding: '32px',
  },
  tableResultsHeaderContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 32px',
  },
  headerContainer: {
    boxShadow: 'rgba(0, 0, 0, 0.1) 0px 8px 16px 0px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
    padding: '16px 32px',
  },
  visuallyHidden: {
    border: 0,
    clip: 'rect(0 0 0 0)',
    height: '1px',
    margin: '-1px',
    overflow: 'hidden',
    padding: 0,
    position: 'absolute',
    whiteSpace: 'nowrap',
    width: '1px',
  },
};

export default util;

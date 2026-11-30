// webpack injects these via DefinePlugin (see webpack.config.js); jest needs
// them defined or any component reading them throws ReferenceError.
global.DEVELOPER_MODE = false;
global.ENABLE_LOGGING = false;

// jsdom omits TextEncoder/TextDecoder, but jspdf's PNG support needs them
// as soon as the module loads, so anything importing cms-pdf would throw.
const { TextEncoder, TextDecoder } = require('util');

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

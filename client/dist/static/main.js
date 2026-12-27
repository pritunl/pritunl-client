/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ 384
(module, __unused_webpack_exports, __webpack_require__) {



const { websocketMask, websocketUnmask } = __webpack_require__(611);
const {
  types: { isAnyArrayBuffer }
} = __webpack_require__(23);

const { EMPTY_BUFFER } = __webpack_require__(468);

const FastBuffer = Buffer[Symbol.species];

/**
 * Merges an array of buffers into a new buffer.
 *
 * @param {Buffer[]} list The array of buffers to concat
 * @param {Number} totalLength The total length of buffers in the list
 * @return {Buffer} The resulting buffer
 * @public
 */
function concat(list, totalLength) {
  if (list.length === 0) return EMPTY_BUFFER;
  if (list.length === 1) return list[0];

  const target = Buffer.allocUnsafe(totalLength);
  let offset = 0;

  for (let i = 0; i < list.length; i++) {
    const buf = list[i];
    target.set(buf, offset);
    offset += buf.length;
  }

  if (offset < totalLength) {
    return new FastBuffer(target.buffer, target.byteOffset, offset);
  }

  return target;
}

/**
 * Merges an array of buffers into a new unpooled buffer.
 *
 * @param {Buffer[]} list The array of buffers to concat
 * @param {Number} totalLength The total length of buffers in the list
 * @return {Buffer} The resulting buffer
 * @public
 */
function concatSlow(list, totalLength) {
  if (list.length === 0) return EMPTY_BUFFER;
  if (list.length === 1) {
    const buf = list[0];

    if (buf.length === buf.buffer.byteLength) return buf;

    const target = Buffer.allocUnsafeSlow(buf.length);
    target.set(buf);
    return target;
  }

  const target = Buffer.allocUnsafeSlow(totalLength);
  let offset = 0;

  for (let i = 0; i < list.length; i++) {
    const buf = list[i];
    target.set(buf, offset);
    offset += buf.length;
  }

  if (offset < totalLength) {
    //
    // Guard against exposing uninitialized memory if `totalLength` is larger
    // than the actual data written. Normally unreachable.
    //
    return new FastBuffer(target.buffer, target.byteOffset, offset);
  }

  return target;
}

/**
 * Masks a buffer using the given mask.
 *
 * @param {Buffer} source The buffer to mask
 * @param {Buffer} mask The mask to use
 * @param {Buffer} output The buffer where to store the result
 * @param {Number} offset The offset at which to start writing
 * @param {Number} length The number of bytes to mask.
 * @public
 */
function _mask(source, mask, output, offset, length) {
  for (let i = 0; i < length; i++) {
    output[offset + i] = source[i] ^ mask[i & 3];
  }
}

/**
 * Unmasks a buffer using the given mask.
 *
 * @param {Buffer} buffer The buffer to unmask
 * @param {Buffer} mask The mask to use
 * @public
 */
function _unmask(buffer, mask) {
  for (let i = 0; i < buffer.length; i++) {
    buffer[i] ^= mask[i & 3];
  }
}

/**
 * Converts a buffer to an `ArrayBuffer`.
 *
 * @param {Buffer} buf The buffer to convert
 * @return {ArrayBuffer} Converted buffer
 * @public
 */
function toArrayBuffer(buf) {
  if (buf.length === buf.buffer.byteLength) {
    return buf.buffer;
  }

  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
}

/**
 * Converts `data` to a `Buffer`.
 *
 * @param {*} data The data to convert
 * @return {Buffer} The buffer
 * @throws {TypeError}
 * @public
 */
function toBuffer(data) {
  toBuffer.readOnly = true;

  if (Buffer.isBuffer(data)) return data;

  let buf;

  if (isAnyArrayBuffer(data)) {
    buf = new FastBuffer(data);
  } else if (ArrayBuffer.isView(data)) {
    buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
  } else {
    buf = Buffer.from(data);
    toBuffer.readOnly = false;
  }

  return buf;
}

module.exports = {
  concat,
  concatSlow,
  mask: _mask,
  toArrayBuffer,
  toBuffer,
  unmask: _unmask
};

/* istanbul ignore else */
if (websocketMask) {
  module.exports.mask = function (source, mask, output, offset, length) {
    if (length < 24) _mask(source, mask, output, offset, length);
    else websocketMask(source, mask, output, offset, length);
  };

  module.exports.unmask = function (buffer, mask) {
    if (buffer.length < 24) _unmask(buffer, mask);
    else websocketUnmask(buffer, mask);
  };
} else if (!{}.WS_NO_BUFFER_UTIL) {
  try {
    const bufferUtil = __webpack_require__(617);

    module.exports.mask = function (source, mask, output, offset, length) {
      if (length < 48) _mask(source, mask, output, offset, length);
      else bufferUtil.mask(source, mask, output, offset, length);
    };

    module.exports.unmask = function (buffer, mask) {
      if (buffer.length < 32) _unmask(buffer, mask);
      else bufferUtil.unmask(buffer, mask);
    };
  } catch (e) {
    // Continue regardless of the error.
  }
}


/***/ },

/***/ 468
(module) {



const BINARY_TYPES = ['nodebuffer', 'arraybuffer', 'fragments'];
const hasBlob = typeof Blob !== 'undefined';

if (hasBlob) BINARY_TYPES.push('blob');

module.exports = {
  BINARY_TYPES,
  CLOSE_TIMEOUT: 30000,
  EMPTY_BUFFER: Buffer.alloc(0),
  GUID: '258EAFA5-E914-47DA-95CA-C5AB0DC85B11',
  hasBlob,
  kForOnEventAttribute: Symbol('kIsForOnEventAttribute'),
  kListener: Symbol('kListener'),
  kStatusCode: Symbol('status-code'),
  kWebSocket: Symbol('websocket'),
  NOOP: () => {}
};


/***/ },

/***/ 959
(module, __unused_webpack_exports, __webpack_require__) {



const { kForOnEventAttribute, kListener } = __webpack_require__(468);

const kCode = Symbol('kCode');
const kData = Symbol('kData');
const kError = Symbol('kError');
const kMessage = Symbol('kMessage');
const kReason = Symbol('kReason');
const kTarget = Symbol('kTarget');
const kType = Symbol('kType');
const kWasClean = Symbol('kWasClean');

/**
 * Class representing an event.
 */
class Event {
  /**
   * Create a new `Event`.
   *
   * @param {String} type The name of the event
   * @throws {TypeError} If the `type` argument is not specified
   */
  constructor(type) {
    this[kTarget] = null;
    this[kType] = type;
  }

  /**
   * @type {*}
   */
  get target() {
    return this[kTarget];
  }

  /**
   * @type {String}
   */
  get type() {
    return this[kType];
  }
}

Object.defineProperty(Event.prototype, 'target', { enumerable: true });
Object.defineProperty(Event.prototype, 'type', { enumerable: true });

/**
 * Class representing a close event.
 *
 * @extends Event
 */
class CloseEvent extends Event {
  /**
   * Create a new `CloseEvent`.
   *
   * @param {String} type The name of the event
   * @param {Object} [options] A dictionary object that allows for setting
   *     attributes via object members of the same name
   * @param {Number} [options.code=0] The status code explaining why the
   *     connection was closed
   * @param {String} [options.reason=''] A human-readable string explaining why
   *     the connection was closed
   * @param {Boolean} [options.wasClean=false] Indicates whether or not the
   *     connection was cleanly closed
   */
  constructor(type, options = {}) {
    super(type);

    this[kCode] = options.code === undefined ? 0 : options.code;
    this[kReason] = options.reason === undefined ? '' : options.reason;
    this[kWasClean] = options.wasClean === undefined ? false : options.wasClean;
  }

  /**
   * @type {Number}
   */
  get code() {
    return this[kCode];
  }

  /**
   * @type {String}
   */
  get reason() {
    return this[kReason];
  }

  /**
   * @type {Boolean}
   */
  get wasClean() {
    return this[kWasClean];
  }
}

Object.defineProperty(CloseEvent.prototype, 'code', { enumerable: true });
Object.defineProperty(CloseEvent.prototype, 'reason', { enumerable: true });
Object.defineProperty(CloseEvent.prototype, 'wasClean', { enumerable: true });

/**
 * Class representing an error event.
 *
 * @extends Event
 */
class ErrorEvent extends Event {
  /**
   * Create a new `ErrorEvent`.
   *
   * @param {String} type The name of the event
   * @param {Object} [options] A dictionary object that allows for setting
   *     attributes via object members of the same name
   * @param {*} [options.error=null] The error that generated this event
   * @param {String} [options.message=''] The error message
   */
  constructor(type, options = {}) {
    super(type);

    this[kError] = options.error === undefined ? null : options.error;
    this[kMessage] = options.message === undefined ? '' : options.message;
  }

  /**
   * @type {*}
   */
  get error() {
    return this[kError];
  }

  /**
   * @type {String}
   */
  get message() {
    return this[kMessage];
  }
}

Object.defineProperty(ErrorEvent.prototype, 'error', { enumerable: true });
Object.defineProperty(ErrorEvent.prototype, 'message', { enumerable: true });

/**
 * Class representing a message event.
 *
 * @extends Event
 */
class MessageEvent extends Event {
  /**
   * Create a new `MessageEvent`.
   *
   * @param {String} type The name of the event
   * @param {Object} [options] A dictionary object that allows for setting
   *     attributes via object members of the same name
   * @param {*} [options.data=null] The message content
   */
  constructor(type, options = {}) {
    super(type);

    this[kData] = options.data === undefined ? null : options.data;
  }

  /**
   * @type {*}
   */
  get data() {
    return this[kData];
  }
}

Object.defineProperty(MessageEvent.prototype, 'data', { enumerable: true });

/**
 * This provides methods for emulating the `EventTarget` interface. It's not
 * meant to be used directly.
 *
 * @mixin
 */
const EventTarget = {
  /**
   * Register an event listener.
   *
   * @param {String} type A string representing the event type to listen for
   * @param {(Function|Object)} handler The listener to add
   * @param {Object} [options] An options object specifies characteristics about
   *     the event listener
   * @param {Boolean} [options.once=false] A `Boolean` indicating that the
   *     listener should be invoked at most once after being added. If `true`,
   *     the listener would be automatically removed when invoked.
   * @public
   */
  addEventListener(type, handler, options = {}) {
    for (const listener of this.listeners(type)) {
      if (
        !options[kForOnEventAttribute] &&
        listener[kListener] === handler &&
        !listener[kForOnEventAttribute]
      ) {
        return;
      }
    }

    let wrapper;

    if (type === 'message') {
      wrapper = function onMessage(data, isBinary) {
        const event = new MessageEvent('message', {
          data: isBinary ? data : data.toString()
        });

        event[kTarget] = this;
        callListener(handler, this, event);
      };
    } else if (type === 'close') {
      wrapper = function onClose(code, message) {
        const event = new CloseEvent('close', {
          code,
          reason: message.toString(),
          wasClean: this._closeFrameReceived && this._closeFrameSent
        });

        event[kTarget] = this;
        callListener(handler, this, event);
      };
    } else if (type === 'error') {
      wrapper = function onError(error) {
        const event = new ErrorEvent('error', {
          error,
          message: error.message
        });

        event[kTarget] = this;
        callListener(handler, this, event);
      };
    } else if (type === 'open') {
      wrapper = function onOpen() {
        const event = new Event('open');

        event[kTarget] = this;
        callListener(handler, this, event);
      };
    } else {
      return;
    }

    wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
    wrapper[kListener] = handler;

    if (options.once) {
      this.once(type, wrapper);
    } else {
      this.on(type, wrapper);
    }
  },

  /**
   * Remove an event listener.
   *
   * @param {String} type A string representing the event type to remove
   * @param {(Function|Object)} handler The listener to remove
   * @public
   */
  removeEventListener(type, handler) {
    for (const listener of this.listeners(type)) {
      if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
        this.removeListener(type, listener);
        break;
      }
    }
  }
};

module.exports = {
  CloseEvent,
  ErrorEvent,
  Event,
  EventTarget,
  MessageEvent
};

/**
 * Call an event listener
 *
 * @param {(Function|Object)} listener The listener to call
 * @param {*} thisArg The value to use as `this`` when calling the listener
 * @param {Event} event The event to pass to the listener
 * @private
 */
function callListener(listener, thisArg, event) {
  if (typeof listener === 'object' && listener.handleEvent) {
    listener.handleEvent.call(listener, event);
  } else {
    listener.call(thisArg, event);
  }
}


/***/ },

/***/ 52
(module, __unused_webpack_exports, __webpack_require__) {



const { tokenChars } = __webpack_require__(694);

/**
 * Adds an offer to the map of extension offers or a parameter to the map of
 * parameters.
 *
 * @param {Object} dest The map of extension offers or parameters
 * @param {String} name The extension or parameter name
 * @param {(Object|Boolean|String)} elem The extension parameters or the
 *     parameter value
 * @private
 */
function push(dest, name, elem) {
  if (dest[name] === undefined) dest[name] = [elem];
  else dest[name].push(elem);
}

/**
 * Parses the `Sec-WebSocket-Extensions` header into an object.
 *
 * @param {String} header The field value of the header
 * @return {Object} The parsed object
 * @public
 */
function parse(header) {
  const offers = Object.create(null);
  let params = Object.create(null);
  let mustUnescape = false;
  let isEscaping = false;
  let inQuotes = false;
  let extensionName;
  let paramName;
  let start = -1;
  let code = -1;
  let end = -1;
  let i = 0;

  for (; i < header.length; i++) {
    code = header.charCodeAt(i);

    if (extensionName === undefined) {
      if (end === -1 && tokenChars[code] === 1) {
        if (start === -1) start = i;
      } else if (
        i !== 0 &&
        (code === 0x20 /* ' ' */ || code === 0x09) /* '\t' */
      ) {
        if (end === -1 && start !== -1) end = i;
      } else if (code === 0x3b /* ';' */ || code === 0x2c /* ',' */) {
        if (start === -1) {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }

        if (end === -1) end = i;
        const name = header.slice(start, end);
        if (code === 0x2c) {
          push(offers, name, params);
          params = Object.create(null);
        } else {
          extensionName = name;
        }

        start = end = -1;
      } else {
        throw new SyntaxError(`Unexpected character at index ${i}`);
      }
    } else if (paramName === undefined) {
      if (end === -1 && tokenChars[code] === 1) {
        if (start === -1) start = i;
      } else if (code === 0x20 || code === 0x09) {
        if (end === -1 && start !== -1) end = i;
      } else if (code === 0x3b || code === 0x2c) {
        if (start === -1) {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }

        if (end === -1) end = i;
        push(params, header.slice(start, end), true);
        if (code === 0x2c) {
          push(offers, extensionName, params);
          params = Object.create(null);
          extensionName = undefined;
        }

        start = end = -1;
      } else if (code === 0x3d /* '=' */ && start !== -1 && end === -1) {
        paramName = header.slice(start, i);
        start = end = -1;
      } else {
        throw new SyntaxError(`Unexpected character at index ${i}`);
      }
    } else {
      //
      // The value of a quoted-string after unescaping must conform to the
      // token ABNF, so only token characters are valid.
      // Ref: https://tools.ietf.org/html/rfc6455#section-9.1
      //
      if (isEscaping) {
        if (tokenChars[code] !== 1) {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
        if (start === -1) start = i;
        else if (!mustUnescape) mustUnescape = true;
        isEscaping = false;
      } else if (inQuotes) {
        if (tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (code === 0x22 /* '"' */ && start !== -1) {
          inQuotes = false;
          end = i;
        } else if (code === 0x5c /* '\' */) {
          isEscaping = true;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      } else if (code === 0x22 && header.charCodeAt(i - 1) === 0x3d) {
        inQuotes = true;
      } else if (end === -1 && tokenChars[code] === 1) {
        if (start === -1) start = i;
      } else if (start !== -1 && (code === 0x20 || code === 0x09)) {
        if (end === -1) end = i;
      } else if (code === 0x3b || code === 0x2c) {
        if (start === -1) {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }

        if (end === -1) end = i;
        let value = header.slice(start, end);
        if (mustUnescape) {
          value = value.replace(/\\/g, '');
          mustUnescape = false;
        }
        push(params, paramName, value);
        if (code === 0x2c) {
          push(offers, extensionName, params);
          params = Object.create(null);
          extensionName = undefined;
        }

        paramName = undefined;
        start = end = -1;
      } else {
        throw new SyntaxError(`Unexpected character at index ${i}`);
      }
    }
  }

  if (start === -1 || inQuotes || code === 0x20 || code === 0x09) {
    throw new SyntaxError('Unexpected end of input');
  }

  if (end === -1) end = i;
  const token = header.slice(start, end);
  if (extensionName === undefined) {
    push(offers, token, params);
  } else {
    if (paramName === undefined) {
      push(params, token, true);
    } else if (mustUnescape) {
      push(params, paramName, token.replace(/\\/g, ''));
    } else {
      push(params, paramName, token);
    }
    push(offers, extensionName, params);
  }

  return offers;
}

/**
 * Builds the `Sec-WebSocket-Extensions` header field value.
 *
 * @param {Object} extensions The map of extensions and parameters to format
 * @return {String} A string representing the given object
 * @public
 */
function format(extensions) {
  return Object.keys(extensions)
    .map((extension) => {
      let configurations = extensions[extension];
      if (!Array.isArray(configurations)) configurations = [configurations];
      return configurations
        .map((params) => {
          return [extension]
            .concat(
              Object.keys(params).map((k) => {
                let values = params[k];
                if (!Array.isArray(values)) values = [values];
                return values
                  .map((v) => (v === true ? k : `${k}=${v}`))
                  .join('; ');
              })
            )
            .join('; ');
        })
        .join(', ');
    })
    .join(', ');
}

module.exports = { format, parse };


/***/ },

/***/ 593
(module) {



const kDone = Symbol('kDone');
const kRun = Symbol('kRun');

/**
 * A very simple job queue with adjustable concurrency. Adapted from
 * https://github.com/STRML/async-limiter
 */
class Limiter {
  /**
   * Creates a new `Limiter`.
   *
   * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
   *     to run concurrently
   */
  constructor(concurrency) {
    this[kDone] = () => {
      this.pending--;
      this[kRun]();
    };
    this.concurrency = concurrency || Infinity;
    this.jobs = [];
    this.pending = 0;
  }

  /**
   * Adds a job to the queue.
   *
   * @param {Function} job The job to run
   * @public
   */
  add(job) {
    this.jobs.push(job);
    this[kRun]();
  }

  /**
   * Removes a job from the queue and runs it if possible.
   *
   * @private
   */
  [kRun]() {
    if (this.pending === this.concurrency) return;

    if (this.jobs.length) {
      const job = this.jobs.shift();

      this.pending++;
      job(this[kDone]);
    }
  }
}

module.exports = Limiter;


/***/ },

/***/ 361
(module, __unused_webpack_exports, __webpack_require__) {



const zlib = __webpack_require__(106);

const bufferUtil = __webpack_require__(384);
const Limiter = __webpack_require__(593);
const { kStatusCode } = __webpack_require__(468);

const FastBuffer = Buffer[Symbol.species];
const TRAILER = Buffer.from([0x00, 0x00, 0xff, 0xff]);
const kPerMessageDeflate = Symbol('permessage-deflate');
const kTotalLength = Symbol('total-length');
const kCallback = Symbol('callback');
const kBuffers = Symbol('buffers');
const kError = Symbol('error');
const windowBitsRegex = /^(?:[89]|1[0-5])$/;

//
// We limit zlib concurrency, which prevents severe memory fragmentation
// as documented in https://github.com/nodejs/node/issues/8871#issuecomment-250915913
// and https://github.com/websockets/ws/issues/1202
//
// Intentionally global; it's the global thread pool that's an issue.
//
let zlibLimiter;

/**
 * permessage-deflate implementation.
 */
class PerMessageDeflate {
  /**
   * Creates a PerMessageDeflate instance.
   *
   * @param {Object} [options] Configuration options
   * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
   *     for, or request, a custom client window size
   * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
   *     acknowledge disabling of client context takeover
   * @param {Number} [options.concurrencyLimit=10] The number of concurrent
   *     calls to zlib
   * @param {Boolean} [options.isServer=false] Create the instance in either
   *     server or client mode
   * @param {Number} [options.maxPayload=0] The maximum allowed message length
   * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
   *     use of a custom server window size
   * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
   *     disabling of server context takeover
   * @param {Number} [options.threshold=1024] Size (in bytes) below which
   *     messages should not be compressed if context takeover is disabled
   * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
   *     deflate
   * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
   *     inflate
   */
  constructor(options) {
    this._options = options || {};
    this._threshold =
      this._options.threshold !== undefined ? this._options.threshold : 1024;
    this._maxPayload = this._options.maxPayload | 0;
    this._isServer = !!this._options.isServer;
    this._deflate = null;
    this._inflate = null;

    this.params = null;

    if (!zlibLimiter) {
      const concurrency =
        this._options.concurrencyLimit !== undefined
          ? this._options.concurrencyLimit
          : 10;
      zlibLimiter = new Limiter(concurrency);
    }
  }

  /**
   * @type {String}
   */
  static get extensionName() {
    return 'permessage-deflate';
  }

  /**
   * Create an extension negotiation offer.
   *
   * @return {Object} Extension parameters
   * @public
   */
  offer() {
    const params = {};

    if (this._options.serverNoContextTakeover) {
      params.server_no_context_takeover = true;
    }
    if (this._options.clientNoContextTakeover) {
      params.client_no_context_takeover = true;
    }
    if (this._options.serverMaxWindowBits) {
      params.server_max_window_bits = this._options.serverMaxWindowBits;
    }
    if (this._options.clientMaxWindowBits) {
      params.client_max_window_bits = this._options.clientMaxWindowBits;
    } else if (this._options.clientMaxWindowBits == null) {
      params.client_max_window_bits = true;
    }

    return params;
  }

  /**
   * Accept an extension negotiation offer/response.
   *
   * @param {Array} configurations The extension negotiation offers/response
   * @return {Object} Accepted configuration
   * @public
   */
  accept(configurations) {
    configurations = this.normalizeParams(configurations);

    this.params = this._isServer
      ? this.acceptAsServer(configurations)
      : this.acceptAsClient(configurations);

    return this.params;
  }

  /**
   * Releases all resources used by the extension.
   *
   * @public
   */
  cleanup() {
    if (this._inflate) {
      this._inflate.close();
      this._inflate = null;
    }

    if (this._deflate) {
      const callback = this._deflate[kCallback];

      this._deflate.close();
      this._deflate = null;

      if (callback) {
        callback(
          new Error(
            'The deflate stream was closed while data was being processed'
          )
        );
      }
    }
  }

  /**
   *  Accept an extension negotiation offer.
   *
   * @param {Array} offers The extension negotiation offers
   * @return {Object} Accepted configuration
   * @private
   */
  acceptAsServer(offers) {
    const opts = this._options;
    const accepted = offers.find((params) => {
      if (
        (opts.serverNoContextTakeover === false &&
          params.server_no_context_takeover) ||
        (params.server_max_window_bits &&
          (opts.serverMaxWindowBits === false ||
            (typeof opts.serverMaxWindowBits === 'number' &&
              opts.serverMaxWindowBits > params.server_max_window_bits))) ||
        (typeof opts.clientMaxWindowBits === 'number' &&
          (typeof params.client_max_window_bits === 'number'
            ? opts.clientMaxWindowBits > params.client_max_window_bits
            : !params.client_max_window_bits))
      ) {
        return false;
      }

      return true;
    });

    if (!accepted) {
      throw new Error('None of the extension offers can be accepted');
    }

    if (opts.serverNoContextTakeover) {
      accepted.server_no_context_takeover = true;
    }
    if (opts.clientNoContextTakeover) {
      accepted.client_no_context_takeover = true;
    }
    if (typeof opts.serverMaxWindowBits === 'number') {
      accepted.server_max_window_bits = opts.serverMaxWindowBits;
    }
    if (typeof opts.clientMaxWindowBits === 'number') {
      accepted.client_max_window_bits = opts.clientMaxWindowBits;
    } else if (
      accepted.client_max_window_bits === true ||
      opts.clientMaxWindowBits === false
    ) {
      delete accepted.client_max_window_bits;
    }

    return accepted;
  }

  /**
   * Accept the extension negotiation response.
   *
   * @param {Array} response The extension negotiation response
   * @return {Object} Accepted configuration
   * @private
   */
  acceptAsClient(response) {
    if (response.length > 1) {
      throw new Error('Multiple extension negotiation responses');
    }

    const params = response[0];

    if (!params.client_no_context_takeover) {
      if (this._options.clientNoContextTakeover) {
        params.client_no_context_takeover = true;
      }
    } else if (this._options.clientNoContextTakeover === false) {
      throw new Error('Unexpected parameter "client_no_context_takeover"');
    }

    if (
      this._options.serverNoContextTakeover &&
      !params.server_no_context_takeover
    ) {
      throw new Error('Missing parameter "server_no_context_takeover"');
    }

    if (!params.client_max_window_bits) {
      if (typeof this._options.clientMaxWindowBits === 'number') {
        params.client_max_window_bits = this._options.clientMaxWindowBits;
      }
    } else if (
      this._options.clientMaxWindowBits === false ||
      (typeof this._options.clientMaxWindowBits === 'number' &&
        params.client_max_window_bits > this._options.clientMaxWindowBits)
    ) {
      throw new Error(
        'Unexpected or invalid parameter "client_max_window_bits"'
      );
    }

    if (
      typeof this._options.serverMaxWindowBits === 'number' &&
      (!params.server_max_window_bits ||
        params.server_max_window_bits > this._options.serverMaxWindowBits)
    ) {
      throw new Error('Missing or invalid parameter "server_max_window_bits"');
    }

    return params;
  }

  /**
   * Normalize parameters.
   *
   * @param {Array} configurations The extension negotiation offers/response
   * @return {Array} The offers/response with normalized parameters
   * @private
   */
  normalizeParams(configurations) {
    configurations.forEach((params) => {
      Object.keys(params).forEach((key) => {
        let value = params[key];

        if (value.length > 1) {
          throw new Error(`Parameter "${key}" must have only a single value`);
        }

        value = value[0];

        if (key === 'client_max_window_bits') {
          if (value !== true) {
            if (!windowBitsRegex.test(value)) {
              throw new TypeError(
                `Invalid value for parameter "${key}": ${value}`
              );
            }
            value = +value;
          } else if (!this._isServer) {
            throw new TypeError(
              `Invalid value for parameter "${key}": ${value}`
            );
          }
        } else if (key === 'server_max_window_bits') {
          if (!windowBitsRegex.test(value)) {
            throw new TypeError(
              `Invalid value for parameter "${key}": ${value}`
            );
          }
          value = +value;
        } else if (
          key === 'client_no_context_takeover' ||
          key === 'server_no_context_takeover'
        ) {
          if (value !== true) {
            throw new TypeError(
              `Invalid value for parameter "${key}": ${value}`
            );
          }
        } else {
          throw new Error(`Unknown parameter "${key}"`);
        }

        params[key] = value;
      });
    });

    return configurations;
  }

  /**
   * Decompress data. Concurrency limited.
   *
   * @param {Buffer} data Compressed data
   * @param {Boolean} fin Specifies whether or not this is the last fragment
   * @param {Function} callback Callback
   * @public
   */
  decompress(data, fin, callback) {
    zlibLimiter.add((done) => {
      this._decompress(data, fin, (err, result) => {
        done();
        callback(err, result);
      });
    });
  }

  /**
   * Compress data. Concurrency limited.
   *
   * @param {(Buffer|String)} data Data to compress
   * @param {Boolean} fin Specifies whether or not this is the last fragment
   * @param {Function} callback Callback
   * @public
   */
  compress(data, fin, callback) {
    zlibLimiter.add((done) => {
      this._compress(data, fin, (err, result) => {
        done();
        callback(err, result);
      });
    });
  }

  /**
   * Decompress data.
   *
   * @param {Buffer} data Compressed data
   * @param {Boolean} fin Specifies whether or not this is the last fragment
   * @param {Function} callback Callback
   * @private
   */
  _decompress(data, fin, callback) {
    const endpoint = this._isServer ? 'client' : 'server';

    if (!this._inflate) {
      const key = `${endpoint}_max_window_bits`;
      const windowBits =
        typeof this.params[key] !== 'number'
          ? zlib.Z_DEFAULT_WINDOWBITS
          : this.params[key];

      this._inflate = zlib.createInflateRaw({
        ...this._options.zlibInflateOptions,
        windowBits
      });
      this._inflate[kPerMessageDeflate] = this;
      this._inflate[kTotalLength] = 0;
      this._inflate[kBuffers] = [];
      this._inflate.on('error', inflateOnError);
      this._inflate.on('data', inflateOnData);
    }

    this._inflate[kCallback] = callback;

    this._inflate.write(data);
    if (fin) this._inflate.write(TRAILER);

    this._inflate.flush(() => {
      const err = this._inflate[kError];

      if (err) {
        this._inflate.close();
        this._inflate = null;
        callback(err);
        return;
      }

      //
      // The decompressed payload of non final fragments is copied into
      // standalone, unpooled buffers to prevent unnecessary memory from being
      // retained. As an example consider a fragment payload that is a complete
      // raw deflate stream with BFINAL set, followed by one extra byte as in
      // https://github.com/websockets/ws/pull/1840#issuecomment-791581713.
      // Assume that once decompressed, the result is a small buffer. That
      // buffer is a view into the inflate stream output buffer that is retained
      // for the lifetime of the view. Because the inflate stream closes
      // automatically afterward, repeated payloads like this allocate new
      // inflate streams and output buffers each time and pin them as well.
      //
      const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
      const data = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);

      if (this._inflate._readableState.endEmitted) {
        this._inflate.close();
        this._inflate = null;
      } else {
        this._inflate[kTotalLength] = 0;
        this._inflate[kBuffers] = [];

        if (fin && this.params[`${endpoint}_no_context_takeover`]) {
          this._inflate.reset();
        }
      }

      callback(null, data);
    });
  }

  /**
   * Compress data.
   *
   * @param {(Buffer|String)} data Data to compress
   * @param {Boolean} fin Specifies whether or not this is the last fragment
   * @param {Function} callback Callback
   * @private
   */
  _compress(data, fin, callback) {
    const endpoint = this._isServer ? 'server' : 'client';

    if (!this._deflate) {
      const key = `${endpoint}_max_window_bits`;
      const windowBits =
        typeof this.params[key] !== 'number'
          ? zlib.Z_DEFAULT_WINDOWBITS
          : this.params[key];

      this._deflate = zlib.createDeflateRaw({
        ...this._options.zlibDeflateOptions,
        windowBits
      });

      this._deflate[kTotalLength] = 0;
      this._deflate[kBuffers] = [];

      this._deflate.on('data', deflateOnData);
    }

    this._deflate[kCallback] = callback;

    this._deflate.write(data);
    this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
      if (!this._deflate) {
        //
        // The deflate stream was closed while data was being processed.
        //
        return;
      }

      let data = bufferUtil.concat(
        this._deflate[kBuffers],
        this._deflate[kTotalLength]
      );

      if (fin) {
        data = new FastBuffer(data.buffer, data.byteOffset, data.length - 4);
      }

      //
      // Ensure that the callback will not be called again in
      // `PerMessageDeflate#cleanup()`.
      //
      this._deflate[kCallback] = null;

      this._deflate[kTotalLength] = 0;
      this._deflate[kBuffers] = [];

      if (fin && this.params[`${endpoint}_no_context_takeover`]) {
        this._deflate.reset();
      }

      callback(null, data);
    });
  }
}

module.exports = PerMessageDeflate;

/**
 * The listener of the `zlib.DeflateRaw` stream `'data'` event.
 *
 * @param {Buffer} chunk A chunk of data
 * @private
 */
function deflateOnData(chunk) {
  this[kBuffers].push(chunk);
  this[kTotalLength] += chunk.length;
}

/**
 * The listener of the `zlib.InflateRaw` stream `'data'` event.
 *
 * @param {Buffer} chunk A chunk of data
 * @private
 */
function inflateOnData(chunk) {
  this[kTotalLength] += chunk.length;

  if (
    this[kPerMessageDeflate]._maxPayload < 1 ||
    this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload
  ) {
    this[kBuffers].push(chunk);
    return;
  }

  this[kError] = new RangeError('Max payload size exceeded');
  this[kError].code = 'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH';
  this[kError][kStatusCode] = 1009;
  this.removeListener('data', inflateOnData);

  //
  // The choice to employ `zlib.reset()` over `zlib.close()` is dictated by the
  // fact that in Node.js versions prior to 13.10.0, the callback for
  // `zlib.flush()` is not called if `zlib.close()` is used. Utilizing
  // `zlib.reset()` ensures that either the callback is invoked or an error is
  // emitted.
  //
  this.reset();
}

/**
 * The listener of the `zlib.InflateRaw` stream `'error'` event.
 *
 * @param {Error} err The emitted error
 * @private
 */
function inflateOnError(err) {
  //
  // There is no need to call `Zlib#close()` as the handle is automatically
  // closed when an error is emitted.
  //
  this[kPerMessageDeflate]._inflate = null;

  if (this[kError]) {
    this[kCallback](this[kError]);
    return;
  }

  err[kStatusCode] = 1007;
  this[kCallback](err);
}


/***/ },

/***/ 72
(module, __unused_webpack_exports, __webpack_require__) {



const { Writable } = __webpack_require__(203);

const PerMessageDeflate = __webpack_require__(361);
const {
  BINARY_TYPES,
  EMPTY_BUFFER,
  kStatusCode,
  kWebSocket
} = __webpack_require__(468);
const { concat, toArrayBuffer, unmask } = __webpack_require__(384);
const { isValidStatusCode, isValidUTF8 } = __webpack_require__(694);

const FastBuffer = Buffer[Symbol.species];

const GET_INFO = 0;
const GET_PAYLOAD_LENGTH_16 = 1;
const GET_PAYLOAD_LENGTH_64 = 2;
const GET_MASK = 3;
const GET_DATA = 4;
const INFLATING = 5;
const DEFER_EVENT = 6;

/**
 * HyBi Receiver implementation.
 *
 * @extends Writable
 */
class Receiver extends Writable {
  /**
   * Creates a Receiver instance.
   *
   * @param {Object} [options] Options object
   * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
   *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
   *     multiple times in the same tick
   * @param {String} [options.binaryType=nodebuffer] The type for binary data
   * @param {Object} [options.extensions] An object containing the negotiated
   *     extensions
   * @param {Boolean} [options.isServer=false] Specifies whether to operate in
   *     client or server mode
   * @param {Number} [options.maxBufferedChunks=0] The maximum number of
   *     buffered data chunks
   * @param {Number} [options.maxFragments=0] The maximum number of message
   *     fragments
   * @param {Number} [options.maxPayload=0] The maximum allowed message length
   * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
   *     not to skip UTF-8 validation for text and close messages
   */
  constructor(options = {}) {
    super();

    this._allowSynchronousEvents =
      options.allowSynchronousEvents !== undefined
        ? options.allowSynchronousEvents
        : true;
    this._binaryType = options.binaryType || BINARY_TYPES[0];
    this._extensions = options.extensions || {};
    this._isServer = !!options.isServer;
    this._maxBufferedChunks = options.maxBufferedChunks | 0;
    this._maxFragments = options.maxFragments | 0;
    this._maxPayload = options.maxPayload | 0;
    this._skipUTF8Validation = !!options.skipUTF8Validation;
    this[kWebSocket] = undefined;

    this._bufferedBytes = 0;
    this._buffers = [];

    this._compressed = false;
    this._payloadLength = 0;
    this._mask = undefined;
    this._fragmented = 0;
    this._masked = false;
    this._fin = false;
    this._opcode = 0;

    this._totalPayloadLength = 0;
    this._messageLength = 0;
    this._numFragments = 0;
    this._fragments = [];

    this._errored = false;
    this._loop = false;
    this._state = GET_INFO;
  }

  /**
   * Implements `Writable.prototype._write()`.
   *
   * @param {Buffer} chunk The chunk of data to write
   * @param {String} encoding The character encoding of `chunk`
   * @param {Function} cb Callback
   * @private
   */
  _write(chunk, encoding, cb) {
    if (this._errored || (this._opcode === 0x08 && this._state === GET_INFO)) {
      cb();
      return;
    }

    if (
      this._maxBufferedChunks > 0 &&
      this._buffers.length >= this._maxBufferedChunks
    ) {
      cb(
        this.createError(
          RangeError,
          'Too many buffered chunks',
          false,
          1008,
          'WS_ERR_TOO_MANY_BUFFERED_PARTS'
        )
      );
      return;
    }

    this._bufferedBytes += chunk.length;
    this._buffers.push(chunk);
    this.startLoop(cb);
  }

  /**
   * Consumes `n` bytes from the buffered data.
   *
   * @param {Number} n The number of bytes to consume
   * @return {Buffer} The consumed bytes
   * @private
   */
  consume(n) {
    this._bufferedBytes -= n;

    if (n === this._buffers[0].length) {
      const buf = this._buffers.shift();

      if (
        !this._fin &&
        !this._compressed &&
        this._state === GET_DATA &&
        buf.length !== buf.buffer.byteLength
      ) {
        //
        // The payload of non-final fragments is copied into unpooled buffers to
        // not retain the whole underlying backing `ArrayBuffer` until the
        // message is complete.
        //
        const dst = Buffer.allocUnsafeSlow(n);
        dst.set(buf);
        return dst;
      }

      return buf;
    }

    if (n < this._buffers[0].length) {
      const buf = this._buffers[0];
      this._buffers[0] = new FastBuffer(
        buf.buffer,
        buf.byteOffset + n,
        buf.length - n
      );

      if (!this._fin && !this._compressed && this._state === GET_DATA) {
        const dst = Buffer.allocUnsafeSlow(n);
        dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n));
        return dst;
      }

      return new FastBuffer(buf.buffer, buf.byteOffset, n);
    }

    let dst;

    if (!this._fin && !this._compressed && this._state === GET_DATA) {
      dst = Buffer.allocUnsafeSlow(n);
    } else {
      dst = Buffer.allocUnsafe(n);
    }

    do {
      const buf = this._buffers[0];
      const offset = dst.length - n;

      if (n >= buf.length) {
        dst.set(this._buffers.shift(), offset);
      } else {
        dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
        this._buffers[0] = new FastBuffer(
          buf.buffer,
          buf.byteOffset + n,
          buf.length - n
        );
      }

      n -= buf.length;
    } while (n > 0);

    return dst;
  }

  /**
   * Starts the parsing loop.
   *
   * @param {Function} cb Callback
   * @private
   */
  startLoop(cb) {
    this._loop = true;

    do {
      switch (this._state) {
        case GET_INFO:
          this.getInfo(cb);
          break;
        case GET_PAYLOAD_LENGTH_16:
          this.getPayloadLength16(cb);
          break;
        case GET_PAYLOAD_LENGTH_64:
          this.getPayloadLength64(cb);
          break;
        case GET_MASK:
          this.getMask();
          break;
        case GET_DATA:
          this.getData(cb);
          break;
        case INFLATING:
        case DEFER_EVENT:
          this._loop = false;
          return;
      }
    } while (this._loop);

    if (!this._errored) cb();
  }

  /**
   * Reads the first two bytes of a frame.
   *
   * @param {Function} cb Callback
   * @private
   */
  getInfo(cb) {
    if (this._bufferedBytes < 2) {
      this._loop = false;
      return;
    }

    let buf = this._buffers[0];

    if (buf.length > 2) {
      //
      // Only advance `this._buffers[0]` by 2 bytes. The first 2 bytes can
      // be read directly from `buf` without allocating another buffer via
      // `this.consume(2)`.
      //
      this._bufferedBytes -= 2;
      this._buffers[0] = new FastBuffer(
        buf.buffer,
        buf.byteOffset + 2,
        buf.length - 2
      );
    } else {
      buf = this.consume(2);
    }

    if ((buf[0] & 0x30) !== 0x00) {
      const error = this.createError(
        RangeError,
        'RSV2 and RSV3 must be clear',
        true,
        1002,
        'WS_ERR_UNEXPECTED_RSV_2_3'
      );

      cb(error);
      return;
    }

    const compressed = (buf[0] & 0x40) === 0x40;

    if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
      const error = this.createError(
        RangeError,
        'RSV1 must be clear',
        true,
        1002,
        'WS_ERR_UNEXPECTED_RSV_1'
      );

      cb(error);
      return;
    }

    this._fin = (buf[0] & 0x80) === 0x80;
    this._opcode = buf[0] & 0x0f;
    this._payloadLength = buf[1] & 0x7f;

    if (this._opcode === 0x00) {
      if (compressed) {
        const error = this.createError(
          RangeError,
          'RSV1 must be clear',
          true,
          1002,
          'WS_ERR_UNEXPECTED_RSV_1'
        );

        cb(error);
        return;
      }

      if (!this._fragmented) {
        const error = this.createError(
          RangeError,
          'invalid opcode 0',
          true,
          1002,
          'WS_ERR_INVALID_OPCODE'
        );

        cb(error);
        return;
      }

      this._opcode = this._fragmented;
    } else if (this._opcode === 0x01 || this._opcode === 0x02) {
      if (this._fragmented) {
        const error = this.createError(
          RangeError,
          `invalid opcode ${this._opcode}`,
          true,
          1002,
          'WS_ERR_INVALID_OPCODE'
        );

        cb(error);
        return;
      }

      this._compressed = compressed;
    } else if (this._opcode > 0x07 && this._opcode < 0x0b) {
      if (!this._fin) {
        const error = this.createError(
          RangeError,
          'FIN must be set',
          true,
          1002,
          'WS_ERR_EXPECTED_FIN'
        );

        cb(error);
        return;
      }

      if (compressed) {
        const error = this.createError(
          RangeError,
          'RSV1 must be clear',
          true,
          1002,
          'WS_ERR_UNEXPECTED_RSV_1'
        );

        cb(error);
        return;
      }

      if (
        this._payloadLength > 0x7d ||
        (this._opcode === 0x08 && this._payloadLength === 1)
      ) {
        const error = this.createError(
          RangeError,
          `invalid payload length ${this._payloadLength}`,
          true,
          1002,
          'WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH'
        );

        cb(error);
        return;
      }
    } else {
      const error = this.createError(
        RangeError,
        `invalid opcode ${this._opcode}`,
        true,
        1002,
        'WS_ERR_INVALID_OPCODE'
      );

      cb(error);
      return;
    }

    if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
    this._masked = (buf[1] & 0x80) === 0x80;

    if (this._isServer) {
      if (!this._masked) {
        const error = this.createError(
          RangeError,
          'MASK must be set',
          true,
          1002,
          'WS_ERR_EXPECTED_MASK'
        );

        cb(error);
        return;
      }
    } else if (this._masked) {
      const error = this.createError(
        RangeError,
        'MASK must be clear',
        true,
        1002,
        'WS_ERR_UNEXPECTED_MASK'
      );

      cb(error);
      return;
    }

    if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
    else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
    else this.haveLength(cb);
  }

  /**
   * Gets extended payload length (7+16).
   *
   * @param {Function} cb Callback
   * @private
   */
  getPayloadLength16(cb) {
    if (this._bufferedBytes < 2) {
      this._loop = false;
      return;
    }

    this._payloadLength = this.consume(2).readUInt16BE(0);
    this.haveLength(cb);
  }

  /**
   * Gets extended payload length (7+64).
   *
   * @param {Function} cb Callback
   * @private
   */
  getPayloadLength64(cb) {
    if (this._bufferedBytes < 8) {
      this._loop = false;
      return;
    }

    const buf = this.consume(8);
    const num = buf.readUInt32BE(0);

    //
    // The maximum safe integer in JavaScript is 2^53 - 1. An error is returned
    // if payload length is greater than this number.
    //
    if (num > Math.pow(2, 53 - 32) - 1) {
      const error = this.createError(
        RangeError,
        'Unsupported WebSocket frame: payload length > 2^53 - 1',
        false,
        1009,
        'WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH'
      );

      cb(error);
      return;
    }

    this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
    this.haveLength(cb);
  }

  /**
   * Payload length has been read.
   *
   * @param {Function} cb Callback
   * @private
   */
  haveLength(cb) {
    if (this._payloadLength && this._opcode < 0x08) {
      this._totalPayloadLength += this._payloadLength;
      if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
        const error = this.createError(
          RangeError,
          'Max payload size exceeded',
          false,
          1009,
          'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH'
        );

        cb(error);
        return;
      }
    }

    if (this._masked) this._state = GET_MASK;
    else this._state = GET_DATA;
  }

  /**
   * Reads mask bytes.
   *
   * @private
   */
  getMask() {
    if (this._bufferedBytes < 4) {
      this._loop = false;
      return;
    }

    this._mask = this.consume(4);
    this._state = GET_DATA;
  }

  /**
   * Reads data bytes.
   *
   * @param {Function} cb Callback
   * @private
   */
  getData(cb) {
    let data = EMPTY_BUFFER;

    if (this._payloadLength) {
      if (this._bufferedBytes < this._payloadLength) {
        this._loop = false;
        return;
      }

      data = this.consume(this._payloadLength);

      if (
        this._masked &&
        (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0
      ) {
        unmask(data, this._mask);
      }
    }

    //
    // The mask is a view into the buffer the stream delivered, which is commonly
    // 64 KiB, and it is not needed once the payload above has been unmasked.
    // Leaving it set would pin that whole buffer until the next frame arrives,
    // which on an idle connection can be indefinitely.
    //
    this._mask = undefined;

    if (this._opcode > 0x07) {
      this.controlMessage(data, cb);
      return;
    }

    if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
      const error = this.createError(
        RangeError,
        'Too many message fragments',
        false,
        1008,
        'WS_ERR_TOO_MANY_BUFFERED_PARTS'
      );

      cb(error);
      return;
    }

    if (this._compressed) {
      this._state = INFLATING;
      this.decompress(data, cb);
      return;
    }

    if (data.length) {
      //
      // This message is not compressed so its length is the sum of the payload
      // length of all fragments.
      //
      this._messageLength = this._totalPayloadLength;
      this._fragments.push(data);
    }

    this.dataMessage(cb);
  }

  /**
   * Decompresses data.
   *
   * @param {Buffer} data Compressed data
   * @param {Function} cb Callback
   * @private
   */
  decompress(data, cb) {
    const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];

    perMessageDeflate.decompress(data, this._fin, (err, buf) => {
      if (err) return cb(err);

      if (buf.length) {
        this._messageLength += buf.length;
        if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
          const error = this.createError(
            RangeError,
            'Max payload size exceeded',
            false,
            1009,
            'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH'
          );

          cb(error);
          return;
        }

        this._fragments.push(buf);
      }

      this.dataMessage(cb);
      if (this._state === GET_INFO) this.startLoop(cb);
    });
  }

  /**
   * Handles a data message.
   *
   * @param {Function} cb Callback
   * @private
   */
  dataMessage(cb) {
    if (!this._fin) {
      this._state = GET_INFO;
      return;
    }

    const messageLength = this._messageLength;
    const fragments = this._fragments;

    this._totalPayloadLength = 0;
    this._messageLength = 0;
    this._fragmented = 0;
    this._numFragments = 0;
    this._fragments = [];

    if (this._opcode === 2) {
      let data;

      if (this._binaryType === 'nodebuffer') {
        data = concat(fragments, messageLength);
      } else if (this._binaryType === 'arraybuffer') {
        data = toArrayBuffer(concat(fragments, messageLength));
      } else if (this._binaryType === 'blob') {
        data = new Blob(fragments);
      } else {
        data = fragments;
      }

      if (this._allowSynchronousEvents) {
        this.emit('message', data, true);
        this._state = GET_INFO;
      } else {
        this._state = DEFER_EVENT;
        setImmediate(() => {
          this.emit('message', data, true);
          this._state = GET_INFO;
          this.startLoop(cb);
        });
      }
    } else {
      const buf = concat(fragments, messageLength);

      if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
        const error = this.createError(
          Error,
          'invalid UTF-8 sequence',
          true,
          1007,
          'WS_ERR_INVALID_UTF8'
        );

        cb(error);
        return;
      }

      if (this._state === INFLATING || this._allowSynchronousEvents) {
        this.emit('message', buf, false);
        this._state = GET_INFO;
      } else {
        this._state = DEFER_EVENT;
        setImmediate(() => {
          this.emit('message', buf, false);
          this._state = GET_INFO;
          this.startLoop(cb);
        });
      }
    }
  }

  /**
   * Handles a control message.
   *
   * @param {Buffer} data Data to handle
   * @return {(Error|RangeError|undefined)} A possible error
   * @private
   */
  controlMessage(data, cb) {
    if (this._opcode === 0x08) {
      if (data.length === 0) {
        this._loop = false;
        this.emit('conclude', 1005, EMPTY_BUFFER);
        this.end();
      } else {
        const code = data.readUInt16BE(0);

        if (!isValidStatusCode(code)) {
          const error = this.createError(
            RangeError,
            `invalid status code ${code}`,
            true,
            1002,
            'WS_ERR_INVALID_CLOSE_CODE'
          );

          cb(error);
          return;
        }

        const buf = new FastBuffer(
          data.buffer,
          data.byteOffset + 2,
          data.length - 2
        );

        if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
          const error = this.createError(
            Error,
            'invalid UTF-8 sequence',
            true,
            1007,
            'WS_ERR_INVALID_UTF8'
          );

          cb(error);
          return;
        }

        this._loop = false;
        this.emit('conclude', code, buf);
        this.end();
      }

      this._state = GET_INFO;
      return;
    }

    if (this._allowSynchronousEvents) {
      this.emit(this._opcode === 0x09 ? 'ping' : 'pong', data);
      this._state = GET_INFO;
    } else {
      this._state = DEFER_EVENT;
      setImmediate(() => {
        this.emit(this._opcode === 0x09 ? 'ping' : 'pong', data);
        this._state = GET_INFO;
        this.startLoop(cb);
      });
    }
  }

  /**
   * Builds an error object.
   *
   * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
   * @param {String} message The error message
   * @param {Boolean} prefix Specifies whether or not to add a default prefix to
   *     `message`
   * @param {Number} statusCode The status code
   * @param {String} errorCode The exposed error code
   * @return {(Error|RangeError)} The error
   * @private
   */
  createError(ErrorCtor, message, prefix, statusCode, errorCode) {
    this._loop = false;
    this._errored = true;

    const err = new ErrorCtor(
      prefix ? `Invalid WebSocket frame: ${message}` : message
    );

    Error.captureStackTrace(err, this.createError);
    err.code = errorCode;
    err[kStatusCode] = statusCode;
    return err;
  }
}

module.exports = Receiver;


/***/ },

/***/ 120
(module, __unused_webpack_exports, __webpack_require__) {

/* eslint no-unused-vars: ["error", { "varsIgnorePattern": "^Duplex" }] */



const { Duplex } = __webpack_require__(203);
const { randomFillSync } = __webpack_require__(982);
const {
  types: { isUint8Array }
} = __webpack_require__(23);

const PerMessageDeflate = __webpack_require__(361);
const { EMPTY_BUFFER, kWebSocket, NOOP } = __webpack_require__(468);
const { isBlob, isValidStatusCode } = __webpack_require__(694);
const { mask: applyMask, toBuffer } = __webpack_require__(384);

const kByteLength = Symbol('kByteLength');
const maskBuffer = Buffer.alloc(4);
const RANDOM_POOL_SIZE = 8 * 1024;
let randomPool;
let randomPoolPointer = RANDOM_POOL_SIZE;

const DEFAULT = 0;
const DEFLATING = 1;
const GET_BLOB_DATA = 2;

/**
 * HyBi Sender implementation.
 */
class Sender {
  /**
   * Creates a Sender instance.
   *
   * @param {Duplex} socket The connection socket
   * @param {Object} [extensions] An object containing the negotiated extensions
   * @param {Function} [generateMask] The function used to generate the masking
   *     key
   */
  constructor(socket, extensions, generateMask) {
    this._extensions = extensions || {};

    if (generateMask) {
      this._generateMask = generateMask;
      this._maskBuffer = Buffer.alloc(4);
    }

    this._socket = socket;

    this._firstFragment = true;
    this._compress = false;

    this._bufferedBytes = 0;
    this._queue = [];
    this._state = DEFAULT;
    this.onerror = NOOP;
    this[kWebSocket] = undefined;
  }

  /**
   * Frames a piece of data according to the HyBi WebSocket protocol.
   *
   * @param {(Buffer|String)} data The data to frame
   * @param {Object} options Options object
   * @param {Boolean} [options.fin=false] Specifies whether or not to set the
   *     FIN bit
   * @param {Function} [options.generateMask] The function used to generate the
   *     masking key
   * @param {Boolean} [options.mask=false] Specifies whether or not to mask
   *     `data`
   * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
   *     key
   * @param {Number} options.opcode The opcode
   * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
   *     modified
   * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
   *     RSV1 bit
   * @return {(Buffer|String)[]} The framed data
   * @public
   */
  static frame(data, options) {
    let mask;
    let merge = false;
    let offset = 2;
    let skipMasking = false;

    if (options.mask) {
      mask = options.maskBuffer || maskBuffer;

      if (options.generateMask) {
        options.generateMask(mask);
      } else {
        if (randomPoolPointer === RANDOM_POOL_SIZE) {
          /* istanbul ignore else  */
          if (randomPool === undefined) {
            //
            // This is lazily initialized because server-sent frames must not
            // be masked so it may never be used.
            //
            randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
          }

          randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
          randomPoolPointer = 0;
        }

        mask[0] = randomPool[randomPoolPointer++];
        mask[1] = randomPool[randomPoolPointer++];
        mask[2] = randomPool[randomPoolPointer++];
        mask[3] = randomPool[randomPoolPointer++];
      }

      skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
      offset = 6;
    }

    let dataLength;

    if (typeof data === 'string') {
      if (
        (!options.mask || skipMasking) &&
        options[kByteLength] !== undefined
      ) {
        dataLength = options[kByteLength];
      } else {
        data = Buffer.from(data);
        dataLength = data.length;
      }
    } else {
      dataLength = data.length;
      merge = options.mask && options.readOnly && !skipMasking;
    }

    let payloadLength = dataLength;

    if (dataLength >= 65536) {
      offset += 8;
      payloadLength = 127;
    } else if (dataLength > 125) {
      offset += 2;
      payloadLength = 126;
    }

    const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);

    target[0] = options.fin ? options.opcode | 0x80 : options.opcode;
    if (options.rsv1) target[0] |= 0x40;

    target[1] = payloadLength;

    if (payloadLength === 126) {
      target.writeUInt16BE(dataLength, 2);
    } else if (payloadLength === 127) {
      target[2] = target[3] = 0;
      target.writeUIntBE(dataLength, 4, 6);
    }

    if (!options.mask) {
      return dataLength ? [target, data] : [target];
    }

    target[1] |= 0x80;
    target[offset - 4] = mask[0];
    target[offset - 3] = mask[1];
    target[offset - 2] = mask[2];
    target[offset - 1] = mask[3];

    if (!dataLength) return [target];
    if (skipMasking) return [target, data];

    if (merge) {
      applyMask(data, mask, target, offset, dataLength);
      return [target];
    }

    applyMask(data, mask, data, 0, dataLength);
    return [target, data];
  }

  /**
   * Sends a close message to the other peer.
   *
   * @param {Number} [code] The status code component of the body
   * @param {(String|Buffer)} [data] The message component of the body
   * @param {Boolean} [mask=false] Specifies whether or not to mask the message
   * @param {Function} [cb] Callback
   * @public
   */
  close(code, data, mask, cb) {
    let buf;

    if (code === undefined) {
      buf = EMPTY_BUFFER;
    } else if (typeof code !== 'number' || !isValidStatusCode(code)) {
      throw new TypeError('First argument must be a valid error code number');
    } else if (data === undefined || !data.length) {
      buf = Buffer.allocUnsafe(2);
      buf.writeUInt16BE(code, 0);
    } else {
      const length = Buffer.byteLength(data);

      if (length > 123) {
        throw new RangeError('The message must not be greater than 123 bytes');
      }

      buf = Buffer.allocUnsafe(2 + length);
      buf.writeUInt16BE(code, 0);

      if (typeof data === 'string') {
        buf.write(data, 2);
      } else if (isUint8Array(data)) {
        buf.set(data, 2);
      } else {
        throw new TypeError('Second argument must be a string or a Uint8Array');
      }
    }

    const options = {
      [kByteLength]: buf.length,
      fin: true,
      generateMask: this._generateMask,
      mask,
      maskBuffer: this._maskBuffer,
      opcode: 0x08,
      readOnly: false,
      rsv1: false
    };

    if (this._state !== DEFAULT) {
      this.enqueue([this.dispatch, buf, false, options, cb]);
    } else {
      this.sendFrame(Sender.frame(buf, options), cb);
    }
  }

  /**
   * Sends a ping message to the other peer.
   *
   * @param {*} data The message to send
   * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
   * @param {Function} [cb] Callback
   * @public
   */
  ping(data, mask, cb) {
    let byteLength;
    let readOnly;

    if (typeof data === 'string') {
      byteLength = Buffer.byteLength(data);
      readOnly = false;
    } else if (isBlob(data)) {
      byteLength = data.size;
      readOnly = false;
    } else {
      data = toBuffer(data);
      byteLength = data.length;
      readOnly = toBuffer.readOnly;
    }

    if (byteLength > 125) {
      throw new RangeError('The data size must not be greater than 125 bytes');
    }

    const options = {
      [kByteLength]: byteLength,
      fin: true,
      generateMask: this._generateMask,
      mask,
      maskBuffer: this._maskBuffer,
      opcode: 0x09,
      readOnly,
      rsv1: false
    };

    if (isBlob(data)) {
      if (this._state !== DEFAULT) {
        this.enqueue([this.getBlobData, data, false, options, cb]);
      } else {
        this.getBlobData(data, false, options, cb);
      }
    } else if (this._state !== DEFAULT) {
      this.enqueue([this.dispatch, data, false, options, cb]);
    } else {
      this.sendFrame(Sender.frame(data, options), cb);
    }
  }

  /**
   * Sends a pong message to the other peer.
   *
   * @param {*} data The message to send
   * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
   * @param {Function} [cb] Callback
   * @public
   */
  pong(data, mask, cb) {
    let byteLength;
    let readOnly;

    if (typeof data === 'string') {
      byteLength = Buffer.byteLength(data);
      readOnly = false;
    } else if (isBlob(data)) {
      byteLength = data.size;
      readOnly = false;
    } else {
      data = toBuffer(data);
      byteLength = data.length;
      readOnly = toBuffer.readOnly;
    }

    if (byteLength > 125) {
      throw new RangeError('The data size must not be greater than 125 bytes');
    }

    const options = {
      [kByteLength]: byteLength,
      fin: true,
      generateMask: this._generateMask,
      mask,
      maskBuffer: this._maskBuffer,
      opcode: 0x0a,
      readOnly,
      rsv1: false
    };

    if (isBlob(data)) {
      if (this._state !== DEFAULT) {
        this.enqueue([this.getBlobData, data, false, options, cb]);
      } else {
        this.getBlobData(data, false, options, cb);
      }
    } else if (this._state !== DEFAULT) {
      this.enqueue([this.dispatch, data, false, options, cb]);
    } else {
      this.sendFrame(Sender.frame(data, options), cb);
    }
  }

  /**
   * Sends a data message to the other peer.
   *
   * @param {*} data The message to send
   * @param {Object} options Options object
   * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
   *     or text
   * @param {Boolean} [options.compress=false] Specifies whether or not to
   *     compress `data`
   * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
   *     last one
   * @param {Boolean} [options.mask=false] Specifies whether or not to mask
   *     `data`
   * @param {Function} [cb] Callback
   * @public
   */
  send(data, options, cb) {
    const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
    let opcode = options.binary ? 2 : 1;
    let rsv1 = options.compress;

    let byteLength;
    let readOnly;

    if (typeof data === 'string') {
      byteLength = Buffer.byteLength(data);
      readOnly = false;
    } else if (isBlob(data)) {
      byteLength = data.size;
      readOnly = false;
    } else {
      data = toBuffer(data);
      byteLength = data.length;
      readOnly = toBuffer.readOnly;
    }

    if (this._firstFragment) {
      this._firstFragment = false;
      if (
        rsv1 &&
        perMessageDeflate &&
        perMessageDeflate.params[
          perMessageDeflate._isServer
            ? 'server_no_context_takeover'
            : 'client_no_context_takeover'
        ]
      ) {
        rsv1 = byteLength >= perMessageDeflate._threshold;
      }
      this._compress = rsv1;
    } else {
      rsv1 = false;
      opcode = 0;
    }

    if (options.fin) this._firstFragment = true;

    const opts = {
      [kByteLength]: byteLength,
      fin: options.fin,
      generateMask: this._generateMask,
      mask: options.mask,
      maskBuffer: this._maskBuffer,
      opcode,
      readOnly,
      rsv1
    };

    if (isBlob(data)) {
      if (this._state !== DEFAULT) {
        this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
      } else {
        this.getBlobData(data, this._compress, opts, cb);
      }
    } else if (this._state !== DEFAULT) {
      this.enqueue([this.dispatch, data, this._compress, opts, cb]);
    } else {
      this.dispatch(data, this._compress, opts, cb);
    }
  }

  /**
   * Gets the contents of a blob as binary data.
   *
   * @param {Blob} blob The blob
   * @param {Boolean} [compress=false] Specifies whether or not to compress
   *     the data
   * @param {Object} options Options object
   * @param {Boolean} [options.fin=false] Specifies whether or not to set the
   *     FIN bit
   * @param {Function} [options.generateMask] The function used to generate the
   *     masking key
   * @param {Boolean} [options.mask=false] Specifies whether or not to mask
   *     `data`
   * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
   *     key
   * @param {Number} options.opcode The opcode
   * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
   *     modified
   * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
   *     RSV1 bit
   * @param {Function} [cb] Callback
   * @private
   */
  getBlobData(blob, compress, options, cb) {
    this._bufferedBytes += options[kByteLength];
    this._state = GET_BLOB_DATA;

    blob
      .arrayBuffer()
      .then((arrayBuffer) => {
        if (this._socket.destroyed) {
          const err = new Error(
            'The socket was closed while the blob was being read'
          );

          //
          // `callCallbacks` is called in the next tick to ensure that errors
          // that might be thrown in the callbacks behave like errors thrown
          // outside the promise chain.
          //
          process.nextTick(callCallbacks, this, err, cb);
          return;
        }

        this._bufferedBytes -= options[kByteLength];
        const data = toBuffer(arrayBuffer);

        if (!compress) {
          this._state = DEFAULT;
          this.sendFrame(Sender.frame(data, options), cb);
          this.dequeue();
        } else {
          this.dispatch(data, compress, options, cb);
        }
      })
      .catch((err) => {
        //
        // `onError` is called in the next tick for the same reason that
        // `callCallbacks` above is.
        //
        process.nextTick(onError, this, err, cb);
      });
  }

  /**
   * Dispatches a message.
   *
   * @param {(Buffer|String)} data The message to send
   * @param {Boolean} [compress=false] Specifies whether or not to compress
   *     `data`
   * @param {Object} options Options object
   * @param {Boolean} [options.fin=false] Specifies whether or not to set the
   *     FIN bit
   * @param {Function} [options.generateMask] The function used to generate the
   *     masking key
   * @param {Boolean} [options.mask=false] Specifies whether or not to mask
   *     `data`
   * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
   *     key
   * @param {Number} options.opcode The opcode
   * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
   *     modified
   * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
   *     RSV1 bit
   * @param {Function} [cb] Callback
   * @private
   */
  dispatch(data, compress, options, cb) {
    if (!compress) {
      this.sendFrame(Sender.frame(data, options), cb);
      return;
    }

    const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];

    this._bufferedBytes += options[kByteLength];
    this._state = DEFLATING;
    perMessageDeflate.compress(data, options.fin, (_, buf) => {
      if (this._socket.destroyed) {
        const err = new Error(
          'The socket was closed while data was being compressed'
        );

        callCallbacks(this, err, cb);
        return;
      }

      this._bufferedBytes -= options[kByteLength];
      this._state = DEFAULT;
      options.readOnly = false;
      this.sendFrame(Sender.frame(buf, options), cb);
      this.dequeue();
    });
  }

  /**
   * Executes queued send operations.
   *
   * @private
   */
  dequeue() {
    while (this._state === DEFAULT && this._queue.length) {
      const params = this._queue.shift();

      this._bufferedBytes -= params[3][kByteLength];
      Reflect.apply(params[0], this, params.slice(1));
    }
  }

  /**
   * Enqueues a send operation.
   *
   * @param {Array} params Send operation parameters.
   * @private
   */
  enqueue(params) {
    this._bufferedBytes += params[3][kByteLength];
    this._queue.push(params);
  }

  /**
   * Sends a frame.
   *
   * @param {(Buffer | String)[]} list The frame to send
   * @param {Function} [cb] Callback
   * @private
   */
  sendFrame(list, cb) {
    if (list.length === 2) {
      this._socket.cork();
      this._socket.write(list[0]);
      this._socket.write(list[1], cb);
      this._socket.uncork();
    } else {
      this._socket.write(list[0], cb);
    }
  }
}

module.exports = Sender;

/**
 * Calls queued callbacks with an error.
 *
 * @param {Sender} sender The `Sender` instance
 * @param {Error} err The error to call the callbacks with
 * @param {Function} [cb] The first callback
 * @private
 */
function callCallbacks(sender, err, cb) {
  if (typeof cb === 'function') cb(err);

  for (let i = 0; i < sender._queue.length; i++) {
    const params = sender._queue[i];
    const callback = params[params.length - 1];

    if (typeof callback === 'function') callback(err);
  }
}

/**
 * Handles a `Sender` error.
 *
 * @param {Sender} sender The `Sender` instance
 * @param {Error} err The error
 * @param {Function} [cb] The first pending callback
 * @private
 */
function onError(sender, err, cb) {
  callCallbacks(sender, err, cb);
  sender.onerror(err);
}


/***/ },

/***/ 497
(module, __unused_webpack_exports, __webpack_require__) {

/* eslint no-unused-vars: ["error", { "varsIgnorePattern": "^WebSocket$" }] */


const WebSocket = __webpack_require__(82);
const { Duplex } = __webpack_require__(203);

/**
 * Emits the `'close'` event on a stream.
 *
 * @param {Duplex} stream The stream.
 * @private
 */
function emitClose(stream) {
  stream.emit('close');
}

/**
 * The listener of the `'end'` event.
 *
 * @private
 */
function duplexOnEnd() {
  if (!this.destroyed && this._writableState.finished) {
    this.destroy();
  }
}

/**
 * The listener of the `'error'` event.
 *
 * @param {Error} err The error
 * @private
 */
function duplexOnError(err) {
  this.removeListener('error', duplexOnError);
  this.destroy();
  if (this.listenerCount('error') === 0) {
    // Do not suppress the throwing behavior.
    this.emit('error', err);
  }
}

/**
 * Wraps a `WebSocket` in a duplex stream.
 *
 * @param {WebSocket} ws The `WebSocket` to wrap
 * @param {Object} [options] The options for the `Duplex` constructor
 * @return {Duplex} The duplex stream
 * @public
 */
function createWebSocketStream(ws, options) {
  let terminateOnDestroy = true;

  const duplex = new Duplex({
    ...options,
    autoDestroy: false,
    emitClose: false,
    objectMode: false,
    writableObjectMode: false
  });

  ws.on('message', function message(msg, isBinary) {
    const data =
      !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;

    if (!duplex.push(data)) ws.pause();
  });

  ws.once('error', function error(err) {
    if (duplex.destroyed) return;

    // Prevent `ws.terminate()` from being called by `duplex._destroy()`.
    //
    // - If the `'error'` event is emitted before the `'open'` event, then
    //   `ws.terminate()` is a noop as no socket is assigned.
    // - Otherwise, the error is re-emitted by the listener of the `'error'`
    //   event of the `Receiver` object. The listener already closes the
    //   connection by calling `ws.close()`. This allows a close frame to be
    //   sent to the other peer. If `ws.terminate()` is called right after this,
    //   then the close frame might not be sent.
    terminateOnDestroy = false;
    duplex.destroy(err);
  });

  ws.once('close', function close() {
    if (duplex.destroyed) return;

    duplex.push(null);
  });

  duplex._destroy = function (err, callback) {
    if (ws.readyState === ws.CLOSED) {
      callback(err);
      process.nextTick(emitClose, duplex);
      return;
    }

    let called = false;

    ws.once('error', function error(err) {
      called = true;
      callback(err);
    });

    ws.once('close', function close() {
      if (!called) callback(err);
      process.nextTick(emitClose, duplex);
    });

    if (terminateOnDestroy) ws.terminate();
  };

  duplex._final = function (callback) {
    if (ws.readyState === ws.CONNECTING) {
      ws.once('open', function open() {
        duplex._final(callback);
      });
      return;
    }

    // If the value of the `_socket` property is `null` it means that `ws` is a
    // client websocket and the handshake failed. In fact, when this happens, a
    // socket is never assigned to the websocket. Wait for the `'error'` event
    // that will be emitted by the websocket.
    if (ws._socket === null) return;

    if (ws._socket._writableState.finished) {
      callback();
      if (duplex._readableState.endEmitted) duplex.destroy();
    } else {
      ws._socket.once('finish', function finish() {
        // `duplex` is not destroyed here because the `'end'` event will be
        // emitted on `duplex` after this `'finish'` event. The EOF signaling
        // `null` chunk is, in fact, pushed when the websocket emits `'close'`.
        callback();
      });
      ws.close();
    }
  };

  duplex._read = function () {
    if (ws.isPaused) ws.resume();
  };

  duplex._write = function (chunk, encoding, callback) {
    if (ws.readyState === ws.CONNECTING) {
      ws.once('open', function open() {
        duplex._write(chunk, encoding, callback);
      });
      return;
    }

    ws.send(chunk, callback);
  };

  duplex.on('end', duplexOnEnd);
  duplex.on('error', duplexOnError);
  return duplex;
}

module.exports = createWebSocketStream;


/***/ },

/***/ 263
(module, __unused_webpack_exports, __webpack_require__) {



const { tokenChars } = __webpack_require__(694);

/**
 * Parses the `Sec-WebSocket-Protocol` header into a set of subprotocol names.
 *
 * @param {String} header The field value of the header
 * @return {Set} The subprotocol names
 * @public
 */
function parse(header) {
  const protocols = new Set();
  let start = -1;
  let end = -1;
  let i = 0;

  for (i; i < header.length; i++) {
    const code = header.charCodeAt(i);

    if (end === -1 && tokenChars[code] === 1) {
      if (start === -1) start = i;
    } else if (
      i !== 0 &&
      (code === 0x20 /* ' ' */ || code === 0x09) /* '\t' */
    ) {
      if (end === -1 && start !== -1) end = i;
    } else if (code === 0x2c /* ',' */) {
      if (start === -1) {
        throw new SyntaxError(`Unexpected character at index ${i}`);
      }

      if (end === -1) end = i;

      const protocol = header.slice(start, end);

      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }

      protocols.add(protocol);
      start = end = -1;
    } else {
      throw new SyntaxError(`Unexpected character at index ${i}`);
    }
  }

  if (start === -1 || end !== -1) {
    throw new SyntaxError('Unexpected end of input');
  }

  const protocol = header.slice(start, i);

  if (protocols.has(protocol)) {
    throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
  }

  protocols.add(protocol);
  return protocols;
}

module.exports = { parse };


/***/ },

/***/ 694
(module, __unused_webpack_exports, __webpack_require__) {



const { isUtf8 } = __webpack_require__(181);

const { hasBlob } = __webpack_require__(468);

//
// Allowed token characters:
//
// '!', '#', '$', '%', '&', ''', '*', '+', '-',
// '.', 0-9, A-Z, '^', '_', '`', a-z, '|', '~'
//
// tokenChars[32] === 0 // ' '
// tokenChars[33] === 1 // '!'
// tokenChars[34] === 0 // '"'
// ...
//
// prettier-ignore
const tokenChars = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 0 - 15
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, // 16 - 31
  0, 1, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, // 32 - 47
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, // 48 - 63
  0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, // 64 - 79
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, // 80 - 95
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, // 96 - 111
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0 // 112 - 127
];

/**
 * Checks if a status code is allowed in a close frame.
 *
 * @param {Number} code The status code
 * @return {Boolean} `true` if the status code is valid, else `false`
 * @public
 */
function isValidStatusCode(code) {
  return (
    (code >= 1000 &&
      code <= 1014 &&
      code !== 1004 &&
      code !== 1005 &&
      code !== 1006) ||
    (code >= 3000 && code <= 4999)
  );
}

/**
 * Checks if a given buffer contains only correct UTF-8.
 * Ported from https://www.cl.cam.ac.uk/%7Emgk25/ucs/utf8_check.c by
 * Markus Kuhn.
 *
 * @param {Buffer} buf The buffer to check
 * @return {Boolean} `true` if `buf` contains only correct UTF-8, else `false`
 * @public
 */
function _isValidUTF8(buf) {
  const len = buf.length;
  let i = 0;

  while (i < len) {
    if ((buf[i] & 0x80) === 0) {
      // 0xxxxxxx
      i++;
    } else if ((buf[i] & 0xe0) === 0xc0) {
      // 110xxxxx 10xxxxxx
      if (
        i + 1 === len ||
        (buf[i + 1] & 0xc0) !== 0x80 ||
        (buf[i] & 0xfe) === 0xc0 // Overlong
      ) {
        return false;
      }

      i += 2;
    } else if ((buf[i] & 0xf0) === 0xe0) {
      // 1110xxxx 10xxxxxx 10xxxxxx
      if (
        i + 2 >= len ||
        (buf[i + 1] & 0xc0) !== 0x80 ||
        (buf[i + 2] & 0xc0) !== 0x80 ||
        (buf[i] === 0xe0 && (buf[i + 1] & 0xe0) === 0x80) || // Overlong
        (buf[i] === 0xed && (buf[i + 1] & 0xe0) === 0xa0) // Surrogate (U+D800 - U+DFFF)
      ) {
        return false;
      }

      i += 3;
    } else if ((buf[i] & 0xf8) === 0xf0) {
      // 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
      if (
        i + 3 >= len ||
        (buf[i + 1] & 0xc0) !== 0x80 ||
        (buf[i + 2] & 0xc0) !== 0x80 ||
        (buf[i + 3] & 0xc0) !== 0x80 ||
        (buf[i] === 0xf0 && (buf[i + 1] & 0xf0) === 0x80) || // Overlong
        (buf[i] === 0xf4 && buf[i + 1] > 0x8f) ||
        buf[i] > 0xf4 // > U+10FFFF
      ) {
        return false;
      }

      i += 4;
    } else {
      return false;
    }
  }

  return true;
}

/**
 * Determines whether a value is a `Blob`.
 *
 * @param {*} value The value to be tested
 * @return {Boolean} `true` if `value` is a `Blob`, else `false`
 * @private
 */
function isBlob(value) {
  return (
    hasBlob &&
    typeof value === 'object' &&
    typeof value.arrayBuffer === 'function' &&
    typeof value.type === 'string' &&
    typeof value.stream === 'function' &&
    (value[Symbol.toStringTag] === 'Blob' ||
      value[Symbol.toStringTag] === 'File')
  );
}

module.exports = {
  isBlob,
  isValidStatusCode,
  isValidUTF8: _isValidUTF8,
  tokenChars
};

/* istanbul ignore else */
if (isUtf8) {
  module.exports.isValidUTF8 = function (buf) {
    return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
  };
} else if (!{}.WS_NO_UTF_8_VALIDATE) {
  try {
    const isValidUTF8 = __webpack_require__(450);

    module.exports.isValidUTF8 = function (buf) {
      return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
    };
  } catch (e) {
    // Continue regardless of the error.
  }
}


/***/ },

/***/ 164
(module, __unused_webpack_exports, __webpack_require__) {

/* eslint no-unused-vars: ["error", { "varsIgnorePattern": "^Duplex$", "caughtErrors": "none" }] */



const EventEmitter = __webpack_require__(434);
const http = __webpack_require__(611);
const { Duplex } = __webpack_require__(203);
const { createHash } = __webpack_require__(982);

const extension = __webpack_require__(52);
const PerMessageDeflate = __webpack_require__(361);
const subprotocol = __webpack_require__(263);
const WebSocket = __webpack_require__(82);
const { CLOSE_TIMEOUT, GUID, kWebSocket } = __webpack_require__(468);

const keyRegex = /^[+/0-9A-Za-z]{22}==$/;

const RUNNING = 0;
const CLOSING = 1;
const CLOSED = 2;

/**
 * Class representing a WebSocket server.
 *
 * @extends EventEmitter
 */
class WebSocketServer extends EventEmitter {
  /**
   * Create a `WebSocketServer` instance.
   *
   * @param {Object} options Configuration options
   * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
   *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
   *     multiple times in the same tick
   * @param {Boolean} [options.autoPong=true] Specifies whether or not to
   *     automatically send a pong in response to a ping
   * @param {Number} [options.backlog=511] The maximum length of the queue of
   *     pending connections
   * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
   *     track clients
   * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
   *     wait for the closing handshake to finish after `websocket.close()` is
   *     called
   * @param {Function} [options.handleProtocols] A hook to handle protocols
   * @param {String} [options.host] The hostname where to bind the server
   * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
   *     buffered data chunks
   * @param {Number} [options.maxFragments=16384] The maximum number of message
   *     fragments
   * @param {Number} [options.maxPayload=104857600] The maximum allowed message
   *     size
   * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
   *     pending automatic pongs
   * @param {Boolean} [options.noServer=false] Enable no server mode
   * @param {String} [options.path] Accept only connections matching this path
   * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
   *     permessage-deflate
   * @param {Number} [options.port] The port where to bind the server
   * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
   *     server to use
   * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
   *     not to skip UTF-8 validation for text and close messages
   * @param {Function} [options.verifyClient] A hook to reject connections
   * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
   *     class to use. It must be the `WebSocket` class or class that extends it
   * @param {Function} [callback] A listener for the `listening` event
   */
  constructor(options, callback) {
    super();

    options = {
      allowSynchronousEvents: true,
      autoPong: true,
      maxBufferedChunks: 256 * 1024,
      maxFragments: 16 * 1024,
      maxPayload: 100 * 1024 * 1024,
      maxPendingAutoPongs: 60,
      skipUTF8Validation: false,
      perMessageDeflate: false,
      handleProtocols: null,
      clientTracking: true,
      closeTimeout: CLOSE_TIMEOUT,
      verifyClient: null,
      noServer: false,
      backlog: null, // use default (511 as implemented in net.js)
      server: null,
      host: null,
      path: null,
      port: null,
      WebSocket,
      ...options
    };

    if (
      (options.port == null && !options.server && !options.noServer) ||
      (options.port != null && (options.server || options.noServer)) ||
      (options.server && options.noServer)
    ) {
      throw new TypeError(
        'One and only one of the "port", "server", or "noServer" options ' +
          'must be specified'
      );
    }

    if (options.port != null) {
      this._server = http.createServer((req, res) => {
        const body = http.STATUS_CODES[426];

        res.writeHead(426, {
          Connection: 'Upgrade',
          'Content-Length': body.length,
          'Content-Type': 'text/plain',
          Upgrade: 'websocket'
        });
        res.end(body);
      });
      this._server.listen(
        options.port,
        options.host,
        options.backlog,
        callback
      );
    } else if (options.server) {
      this._server = options.server;
    }

    if (this._server) {
      const emitConnection = this.emit.bind(this, 'connection');

      this._removeListeners = addListeners(this._server, {
        listening: this.emit.bind(this, 'listening'),
        error: this.emit.bind(this, 'error'),
        upgrade: (req, socket, head) => {
          this.handleUpgrade(req, socket, head, emitConnection);
        }
      });
    }

    if (options.perMessageDeflate === true) options.perMessageDeflate = {};
    if (options.clientTracking) {
      this.clients = new Set();
      this._shouldEmitClose = false;
    }

    this.options = options;
    this._state = RUNNING;
  }

  /**
   * Returns the bound address, the address family name, and port of the server
   * as reported by the operating system if listening on an IP socket.
   * If the server is listening on a pipe or UNIX domain socket, the name is
   * returned as a string.
   *
   * @return {(Object|String|null)} The address of the server
   * @public
   */
  address() {
    if (this.options.noServer) {
      throw new Error('The server is operating in "noServer" mode');
    }

    if (!this._server) return null;
    return this._server.address();
  }

  /**
   * Stop the server from accepting new connections and emit the `'close'` event
   * when all existing connections are closed.
   *
   * @param {Function} [cb] A one-time listener for the `'close'` event
   * @public
   */
  close(cb) {
    if (this._state === CLOSED) {
      if (cb) {
        this.once('close', () => {
          cb(new Error('The server is not running'));
        });
      }

      process.nextTick(emitClose, this);
      return;
    }

    if (cb) this.once('close', cb);

    if (this._state === CLOSING) return;
    this._state = CLOSING;

    if (this.options.noServer || this.options.server) {
      if (this._server) {
        this._removeListeners();
        this._removeListeners = this._server = null;
      }

      if (this.clients) {
        if (!this.clients.size) {
          process.nextTick(emitClose, this);
        } else {
          this._shouldEmitClose = true;
        }
      } else {
        process.nextTick(emitClose, this);
      }
    } else {
      const server = this._server;

      this._removeListeners();
      this._removeListeners = this._server = null;

      //
      // The HTTP/S server was created internally. Close it, and rely on its
      // `'close'` event.
      //
      server.close(() => {
        emitClose(this);
      });
    }
  }

  /**
   * See if a given request should be handled by this server instance.
   *
   * @param {http.IncomingMessage} req Request object to inspect
   * @return {Boolean} `true` if the request is valid, else `false`
   * @public
   */
  shouldHandle(req) {
    if (this.options.path) {
      const index = req.url.indexOf('?');
      const pathname = index !== -1 ? req.url.slice(0, index) : req.url;

      if (pathname !== this.options.path) return false;
    }

    return true;
  }

  /**
   * Handle a HTTP Upgrade request.
   *
   * @param {http.IncomingMessage} req The request object
   * @param {Duplex} socket The network socket between the server and client
   * @param {Buffer} head The first packet of the upgraded stream
   * @param {Function} cb Callback
   * @public
   */
  handleUpgrade(req, socket, head, cb) {
    socket.on('error', socketOnError);

    const key = req.headers['sec-websocket-key'];
    const upgrade = req.headers.upgrade;
    const version = req.headers['sec-websocket-version'];

    if (req.method !== 'GET') {
      const message = 'Invalid HTTP method';
      abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
        Allow: 'GET'
      });
      return;
    }

    if (upgrade === undefined || upgrade.toLowerCase() !== 'websocket') {
      const message = 'Invalid Upgrade header';
      abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
      return;
    }

    if (key === undefined || !keyRegex.test(key)) {
      const message = 'Missing or invalid Sec-WebSocket-Key header';
      abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
      return;
    }

    if (version !== '13' && version !== '8') {
      const message = 'Missing or invalid Sec-WebSocket-Version header';
      abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
        'Sec-WebSocket-Version': '13, 8'
      });
      return;
    }

    if (!this.shouldHandle(req)) {
      abortHandshake(socket, 400);
      return;
    }

    const secWebSocketProtocol = req.headers['sec-websocket-protocol'];
    let protocols = new Set();

    if (secWebSocketProtocol !== undefined) {
      try {
        protocols = subprotocol.parse(secWebSocketProtocol);
      } catch (err) {
        const message = 'Invalid Sec-WebSocket-Protocol header';
        abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
        return;
      }
    }

    const secWebSocketExtensions = req.headers['sec-websocket-extensions'];
    const extensions = {};

    if (
      this.options.perMessageDeflate &&
      secWebSocketExtensions !== undefined
    ) {
      const perMessageDeflate = new PerMessageDeflate({
        ...this.options.perMessageDeflate,
        isServer: true,
        maxPayload: this.options.maxPayload
      });

      try {
        const offers = extension.parse(secWebSocketExtensions);

        if (offers[PerMessageDeflate.extensionName]) {
          perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
          extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
        }
      } catch (err) {
        const message =
          'Invalid or unacceptable Sec-WebSocket-Extensions header';
        abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
        return;
      }
    }

    //
    // Optionally call external client verification handler.
    //
    if (this.options.verifyClient) {
      const info = {
        origin:
          req.headers[`${version === '8' ? 'sec-websocket-origin' : 'origin'}`],
        secure: !!(req.socket.authorized || req.socket.encrypted),
        req
      };

      if (this.options.verifyClient.length === 2) {
        this.options.verifyClient(info, (verified, code, message, headers) => {
          if (!verified) {
            return abortHandshake(socket, code || 401, message, headers);
          }

          this.completeUpgrade(
            extensions,
            key,
            protocols,
            req,
            socket,
            head,
            cb
          );
        });
        return;
      }

      if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
    }

    this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
  }

  /**
   * Upgrade the connection to WebSocket.
   *
   * @param {Object} extensions The accepted extensions
   * @param {String} key The value of the `Sec-WebSocket-Key` header
   * @param {Set} protocols The subprotocols
   * @param {http.IncomingMessage} req The request object
   * @param {Duplex} socket The network socket between the server and client
   * @param {Buffer} head The first packet of the upgraded stream
   * @param {Function} cb Callback
   * @throws {Error} If called more than once with the same socket
   * @private
   */
  completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
    //
    // Destroy the socket if the client has already sent a FIN packet.
    //
    if (!socket.readable || !socket.writable) return socket.destroy();

    if (socket[kWebSocket]) {
      throw new Error(
        'server.handleUpgrade() was called more than once with the same ' +
          'socket, possibly due to a misconfiguration'
      );
    }

    if (this._state > RUNNING) return abortHandshake(socket, 503);

    const digest = createHash('sha1')
      .update(key + GUID)
      .digest('base64');

    const headers = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${digest}`
    ];

    const ws = new this.options.WebSocket(null, undefined, this.options);

    if (protocols.size) {
      //
      // Optionally call external protocol selection handler.
      //
      const protocol = this.options.handleProtocols
        ? this.options.handleProtocols(protocols, req)
        : protocols.values().next().value;

      if (protocol) {
        headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
        ws._protocol = protocol;
      }
    }

    if (extensions[PerMessageDeflate.extensionName]) {
      const params = extensions[PerMessageDeflate.extensionName].params;
      const value = extension.format({
        [PerMessageDeflate.extensionName]: [params]
      });
      headers.push(`Sec-WebSocket-Extensions: ${value}`);
      ws._extensions = extensions;
    }

    //
    // Allow external modification/inspection of handshake headers.
    //
    this.emit('headers', headers, req);

    socket.write(headers.concat('\r\n').join('\r\n'));
    socket.removeListener('error', socketOnError);

    ws.setSocket(socket, head, {
      allowSynchronousEvents: this.options.allowSynchronousEvents,
      maxBufferedChunks: this.options.maxBufferedChunks,
      maxFragments: this.options.maxFragments,
      maxPayload: this.options.maxPayload,
      skipUTF8Validation: this.options.skipUTF8Validation
    });

    if (this.clients) {
      this.clients.add(ws);
      ws.on('close', () => {
        this.clients.delete(ws);

        if (this._shouldEmitClose && !this.clients.size) {
          process.nextTick(emitClose, this);
        }
      });
    }

    cb(ws, req);
  }
}

module.exports = WebSocketServer;

/**
 * Add event listeners on an `EventEmitter` using a map of <event, listener>
 * pairs.
 *
 * @param {EventEmitter} server The event emitter
 * @param {Object.<String, Function>} map The listeners to add
 * @return {Function} A function that will remove the added listeners when
 *     called
 * @private
 */
function addListeners(server, map) {
  for (const event of Object.keys(map)) server.on(event, map[event]);

  return function removeListeners() {
    for (const event of Object.keys(map)) {
      server.removeListener(event, map[event]);
    }
  };
}

/**
 * Emit a `'close'` event on an `EventEmitter`.
 *
 * @param {EventEmitter} server The event emitter
 * @private
 */
function emitClose(server) {
  server._state = CLOSED;
  server.emit('close');
}

/**
 * Handle socket errors.
 *
 * @private
 */
function socketOnError() {
  this.destroy();
}

/**
 * Close the connection when preconditions are not fulfilled.
 *
 * @param {Duplex} socket The socket of the upgrade request
 * @param {Number} code The HTTP response status code
 * @param {String} [message] The HTTP response body
 * @param {Object} [headers] Additional HTTP response headers
 * @private
 */
function abortHandshake(socket, code, message, headers) {
  //
  // The socket is writable unless the user destroyed or ended it before calling
  // `server.handleUpgrade()` or in the `verifyClient` function, which is a user
  // error. Handling this does not make much sense as the worst that can happen
  // is that some of the data written by the user might be discarded due to the
  // call to `socket.end()` below, which triggers an `'error'` event that in
  // turn causes the socket to be destroyed.
  //
  message = message || http.STATUS_CODES[code];
  headers = {
    Connection: 'close',
    'Content-Type': 'text/html',
    'Content-Length': Buffer.byteLength(message),
    ...headers
  };

  socket.once('finish', socket.destroy);

  socket.end(
    `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r\n` +
      Object.keys(headers)
        .map((h) => `${h}: ${headers[h]}`)
        .join('\r\n') +
      '\r\n\r\n' +
      message
  );
}

/**
 * Emit a `'wsClientError'` event on a `WebSocketServer` if there is at least
 * one listener for it, otherwise call `abortHandshake()`.
 *
 * @param {WebSocketServer} server The WebSocket server
 * @param {http.IncomingMessage} req The request object
 * @param {Duplex} socket The socket of the upgrade request
 * @param {Number} code The HTTP response status code
 * @param {String} message The HTTP response body
 * @param {Object} [headers] The HTTP response headers
 * @private
 */
function abortHandshakeOrEmitwsClientError(
  server,
  req,
  socket,
  code,
  message,
  headers
) {
  if (server.listenerCount('wsClientError')) {
    const err = new Error(message);
    Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);

    server.emit('wsClientError', err, socket, req);
  } else {
    abortHandshake(socket, code, message, headers);
  }
}


/***/ },

/***/ 82
(module, __unused_webpack_exports, __webpack_require__) {

/* eslint no-unused-vars: ["error", { "varsIgnorePattern": "^Duplex|Readable$", "caughtErrors": "none" }] */



const EventEmitter = __webpack_require__(434);
const https = __webpack_require__(692);
const http = __webpack_require__(611);
const net = __webpack_require__(278);
const querystring = __webpack_require__(480);
const tls = __webpack_require__(756);
const { randomBytes, createHash } = __webpack_require__(982);
const { Duplex, Readable } = __webpack_require__(203);
const { URL } = __webpack_require__(16);

const PerMessageDeflate = __webpack_require__(361);
const Receiver = __webpack_require__(72);
const Sender = __webpack_require__(120);
const { isBlob } = __webpack_require__(694);

const {
  BINARY_TYPES,
  CLOSE_TIMEOUT,
  EMPTY_BUFFER,
  GUID,
  kForOnEventAttribute,
  kListener,
  kStatusCode,
  kWebSocket,
  NOOP
} = __webpack_require__(468);
const {
  EventTarget: { addEventListener, removeEventListener }
} = __webpack_require__(959);
const { format, parse } = __webpack_require__(52);
const { toBuffer } = __webpack_require__(384);

const kAborted = Symbol('kAborted');
const protocolVersions = [8, 13];
const readyStates = ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'];
const subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;

/**
 * Class representing a WebSocket.
 *
 * @extends EventEmitter
 */
class WebSocket extends EventEmitter {
  /**
   * Create a new `WebSocket`.
   *
   * @param {(String|URL)} address The URL to which to connect
   * @param {(String|String[])} [protocols] The subprotocols
   * @param {Object} [options] Connection options
   */
  constructor(address, protocols, options) {
    super();

    this._binaryType = BINARY_TYPES[0];
    this._closeCode = 1006;
    this._closeFrameReceived = false;
    this._closeFrameSent = false;
    this._closeMessage = EMPTY_BUFFER;
    this._closeTimer = null;
    this._errorEmitted = false;
    this._extensions = {};
    this._paused = false;
    this._protocol = '';
    this._readyState = WebSocket.CONNECTING;
    this._receiver = null;
    this._sender = null;
    this._socket = null;

    if (address !== null) {
      this._bufferedAmount = 0;
      this._isServer = false;
      this._redirects = 0;

      if (protocols === undefined) {
        if (!options || options.protocols === undefined) {
          protocols = [];
        } else if (Array.isArray(options.protocols)) {
          protocols = options.protocols;
        } else {
          protocols = [options.protocols];
        }
      } else if (!Array.isArray(protocols)) {
        if (typeof protocols === 'object' && protocols !== null) {
          options = protocols;

          if (options.protocols === undefined) {
            protocols = [];
          } else if (Array.isArray(options.protocols)) {
            protocols = options.protocols;
          } else {
            protocols = [options.protocols];
          }
        } else {
          protocols = [protocols];
        }
      }

      options = initAsClient(this, address, protocols, options);
    } else {
      this._isServer = true;
    }

    if (options.autoPong) {
      this._autoPong = true;
      this._autoPongComplete = () => autoPongComplete(this);
      this._pendingAutoPongs = 0;
      this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
    }

    this._closeTimeout = options.closeTimeout;
  }

  /**
   * For historical reasons, the custom "nodebuffer" type is used by the default
   * instead of "blob".
   *
   * @type {String}
   */
  get binaryType() {
    return this._binaryType;
  }

  set binaryType(type) {
    if (!BINARY_TYPES.includes(type)) return;

    this._binaryType = type;

    //
    // Allow to change `binaryType` on the fly.
    //
    if (this._receiver) this._receiver._binaryType = type;
  }

  /**
   * @type {Number}
   */
  get bufferedAmount() {
    if (!this._socket) return this._bufferedAmount;

    return this._socket._writableState.length + this._sender._bufferedBytes;
  }

  /**
   * @type {String}
   */
  get extensions() {
    return Object.keys(this._extensions).join();
  }

  /**
   * @type {Boolean}
   */
  get isPaused() {
    return this._paused;
  }

  /**
   * @type {Function}
   */
  /* istanbul ignore next */
  get onclose() {
    return null;
  }

  /**
   * @type {Function}
   */
  /* istanbul ignore next */
  get onerror() {
    return null;
  }

  /**
   * @type {Function}
   */
  /* istanbul ignore next */
  get onopen() {
    return null;
  }

  /**
   * @type {Function}
   */
  /* istanbul ignore next */
  get onmessage() {
    return null;
  }

  /**
   * @type {String}
   */
  get protocol() {
    return this._protocol;
  }

  /**
   * @type {Number}
   */
  get readyState() {
    return this._readyState;
  }

  /**
   * @type {String}
   */
  get url() {
    return this._url;
  }

  /**
   * Set up the socket and the internal resources.
   *
   * @param {Duplex} socket The network socket between the server and client
   * @param {Buffer} head The first packet of the upgraded stream
   * @param {Object} options Options object
   * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
   *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
   *     multiple times in the same tick
   * @param {Function} [options.generateMask] The function used to generate the
   *     masking key
   * @param {Number} [options.maxBufferedChunks=0] The maximum number of
   *     buffered data chunks
   * @param {Number} [options.maxFragments=0] The maximum number of message
   *     fragments
   * @param {Number} [options.maxPayload=0] The maximum allowed message size
   * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
   *     not to skip UTF-8 validation for text and close messages
   * @private
   */
  setSocket(socket, head, options) {
    const receiver = new Receiver({
      allowSynchronousEvents: options.allowSynchronousEvents,
      binaryType: this.binaryType,
      extensions: this._extensions,
      isServer: this._isServer,
      maxBufferedChunks: options.maxBufferedChunks,
      maxFragments: options.maxFragments,
      maxPayload: options.maxPayload,
      skipUTF8Validation: options.skipUTF8Validation
    });

    const sender = new Sender(socket, this._extensions, options.generateMask);

    this._receiver = receiver;
    this._sender = sender;
    this._socket = socket;

    receiver[kWebSocket] = this;
    sender[kWebSocket] = this;
    socket[kWebSocket] = this;

    receiver.on('conclude', receiverOnConclude);
    receiver.on('drain', receiverOnDrain);
    receiver.on('error', receiverOnError);
    receiver.on('message', receiverOnMessage);
    receiver.on('ping', receiverOnPing);
    receiver.on('pong', receiverOnPong);

    sender.onerror = senderOnError;

    //
    // These methods may not be available if `socket` is just a `Duplex`.
    //
    if (socket.setTimeout) socket.setTimeout(0);
    if (socket.setNoDelay) socket.setNoDelay();

    if (head.length > 0) socket.unshift(head);

    socket.on('close', socketOnClose);
    socket.on('data', socketOnData);
    socket.on('end', socketOnEnd);
    socket.on('error', socketOnError);

    this._readyState = WebSocket.OPEN;
    this.emit('open');
  }

  /**
   * Emit the `'close'` event.
   *
   * @private
   */
  emitClose() {
    if (!this._socket) {
      this._readyState = WebSocket.CLOSED;
      this.emit('close', this._closeCode, this._closeMessage);
      return;
    }

    if (this._extensions[PerMessageDeflate.extensionName]) {
      this._extensions[PerMessageDeflate.extensionName].cleanup();
    }

    this._receiver.removeAllListeners();
    this._readyState = WebSocket.CLOSED;
    this.emit('close', this._closeCode, this._closeMessage);
  }

  /**
   * Start a closing handshake.
   *
   *          +----------+   +-----------+   +----------+
   *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
   *    |     +----------+   +-----------+   +----------+     |
   *          +----------+   +-----------+         |
   * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
   *          +----------+   +-----------+   |
   *    |           |                        |   +---+        |
   *                +------------------------+-->|fin| - - - -
   *    |         +---+                      |   +---+
   *     - - - - -|fin|<---------------------+
   *              +---+
   *
   * @param {Number} [code] Status code explaining why the connection is closing
   * @param {(String|Buffer)} [data] The reason why the connection is
   *     closing
   * @public
   */
  close(code, data) {
    if (this.readyState === WebSocket.CLOSED) return;
    if (this.readyState === WebSocket.CONNECTING) {
      const msg = 'WebSocket was closed before the connection was established';
      abortHandshake(this, this._req, msg);
      return;
    }

    if (this.readyState === WebSocket.CLOSING) {
      if (
        this._closeFrameSent &&
        (this._closeFrameReceived || this._receiver._writableState.errorEmitted)
      ) {
        this._socket.end();
      }

      return;
    }

    this._sender.close(code, data, !this._isServer, (err) => {
      //
      // This error is handled by the `'error'` listener on the socket. We only
      // want to know if the close frame has been sent here.
      //
      if (err) return;

      this._closeFrameSent = true;

      if (
        this._closeFrameReceived ||
        this._receiver._writableState.errorEmitted
      ) {
        this._socket.end();
      }
    });

    this._readyState = WebSocket.CLOSING;
    setCloseTimer(this);
  }

  /**
   * Pause the socket.
   *
   * @public
   */
  pause() {
    if (
      this.readyState === WebSocket.CONNECTING ||
      this.readyState === WebSocket.CLOSED
    ) {
      return;
    }

    this._paused = true;
    this._socket.pause();
  }

  /**
   * Send a ping.
   *
   * @param {*} [data] The data to send
   * @param {Boolean} [mask] Indicates whether or not to mask `data`
   * @param {Function} [cb] Callback which is executed when the ping is sent
   * @public
   */
  ping(data, mask, cb) {
    if (this.readyState === WebSocket.CONNECTING) {
      throw new Error('WebSocket is not open: readyState 0 (CONNECTING)');
    }

    if (typeof data === 'function') {
      cb = data;
      data = mask = undefined;
    } else if (typeof mask === 'function') {
      cb = mask;
      mask = undefined;
    }

    if (typeof data === 'number') data = data.toString();

    if (this.readyState !== WebSocket.OPEN) {
      sendAfterClose(this, data, cb);
      return;
    }

    if (mask === undefined) mask = !this._isServer;
    this._sender.ping(data || EMPTY_BUFFER, mask, cb);
  }

  /**
   * Send a pong.
   *
   * @param {*} [data] The data to send
   * @param {Boolean} [mask] Indicates whether or not to mask `data`
   * @param {Function} [cb] Callback which is executed when the pong is sent
   * @public
   */
  pong(data, mask, cb) {
    if (this.readyState === WebSocket.CONNECTING) {
      throw new Error('WebSocket is not open: readyState 0 (CONNECTING)');
    }

    if (typeof data === 'function') {
      cb = data;
      data = mask = undefined;
    } else if (typeof mask === 'function') {
      cb = mask;
      mask = undefined;
    }

    if (typeof data === 'number') data = data.toString();

    if (this.readyState !== WebSocket.OPEN) {
      sendAfterClose(this, data, cb);
      return;
    }

    if (mask === undefined) mask = !this._isServer;
    this._sender.pong(data || EMPTY_BUFFER, mask, cb);
  }

  /**
   * Resume the socket.
   *
   * @public
   */
  resume() {
    if (
      this.readyState === WebSocket.CONNECTING ||
      this.readyState === WebSocket.CLOSED
    ) {
      return;
    }

    this._paused = false;
    if (!this._receiver._writableState.needDrain) this._socket.resume();
  }

  /**
   * Send a data message.
   *
   * @param {*} data The message to send
   * @param {Object} [options] Options object
   * @param {Boolean} [options.binary] Specifies whether `data` is binary or
   *     text
   * @param {Boolean} [options.compress] Specifies whether or not to compress
   *     `data`
   * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
   *     last one
   * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
   * @param {Function} [cb] Callback which is executed when data is written out
   * @public
   */
  send(data, options, cb) {
    if (this.readyState === WebSocket.CONNECTING) {
      throw new Error('WebSocket is not open: readyState 0 (CONNECTING)');
    }

    if (typeof options === 'function') {
      cb = options;
      options = {};
    }

    if (typeof data === 'number') data = data.toString();

    if (this.readyState !== WebSocket.OPEN) {
      sendAfterClose(this, data, cb);
      return;
    }

    const opts = {
      binary: typeof data !== 'string',
      mask: !this._isServer,
      compress: true,
      fin: true,
      ...options
    };

    if (!this._extensions[PerMessageDeflate.extensionName]) {
      opts.compress = false;
    }

    this._sender.send(data || EMPTY_BUFFER, opts, cb);
  }

  /**
   * Forcibly close the connection.
   *
   * @public
   */
  terminate() {
    if (this.readyState === WebSocket.CLOSED) return;
    if (this.readyState === WebSocket.CONNECTING) {
      const msg = 'WebSocket was closed before the connection was established';
      abortHandshake(this, this._req, msg);
      return;
    }

    if (this._socket) {
      this._readyState = WebSocket.CLOSING;
      this._socket.destroy();
    }
  }
}

/**
 * @constant {Number} CONNECTING
 * @memberof WebSocket
 */
Object.defineProperty(WebSocket, 'CONNECTING', {
  enumerable: true,
  value: readyStates.indexOf('CONNECTING')
});

/**
 * @constant {Number} CONNECTING
 * @memberof WebSocket.prototype
 */
Object.defineProperty(WebSocket.prototype, 'CONNECTING', {
  enumerable: true,
  value: readyStates.indexOf('CONNECTING')
});

/**
 * @constant {Number} OPEN
 * @memberof WebSocket
 */
Object.defineProperty(WebSocket, 'OPEN', {
  enumerable: true,
  value: readyStates.indexOf('OPEN')
});

/**
 * @constant {Number} OPEN
 * @memberof WebSocket.prototype
 */
Object.defineProperty(WebSocket.prototype, 'OPEN', {
  enumerable: true,
  value: readyStates.indexOf('OPEN')
});

/**
 * @constant {Number} CLOSING
 * @memberof WebSocket
 */
Object.defineProperty(WebSocket, 'CLOSING', {
  enumerable: true,
  value: readyStates.indexOf('CLOSING')
});

/**
 * @constant {Number} CLOSING
 * @memberof WebSocket.prototype
 */
Object.defineProperty(WebSocket.prototype, 'CLOSING', {
  enumerable: true,
  value: readyStates.indexOf('CLOSING')
});

/**
 * @constant {Number} CLOSED
 * @memberof WebSocket
 */
Object.defineProperty(WebSocket, 'CLOSED', {
  enumerable: true,
  value: readyStates.indexOf('CLOSED')
});

/**
 * @constant {Number} CLOSED
 * @memberof WebSocket.prototype
 */
Object.defineProperty(WebSocket.prototype, 'CLOSED', {
  enumerable: true,
  value: readyStates.indexOf('CLOSED')
});

[
  'binaryType',
  'bufferedAmount',
  'extensions',
  'isPaused',
  'protocol',
  'readyState',
  'url'
].forEach((property) => {
  Object.defineProperty(WebSocket.prototype, property, { enumerable: true });
});

//
// Add the `onopen`, `onerror`, `onclose`, and `onmessage` attributes.
// See https://html.spec.whatwg.org/multipage/comms.html#the-websocket-interface
//
['open', 'error', 'close', 'message'].forEach((method) => {
  Object.defineProperty(WebSocket.prototype, `on${method}`, {
    enumerable: true,
    get() {
      for (const listener of this.listeners(method)) {
        if (listener[kForOnEventAttribute]) return listener[kListener];
      }

      return null;
    },
    set(handler) {
      for (const listener of this.listeners(method)) {
        if (listener[kForOnEventAttribute]) {
          this.removeListener(method, listener);
          break;
        }
      }

      if (typeof handler !== 'function') return;

      this.addEventListener(method, handler, {
        [kForOnEventAttribute]: true
      });
    }
  });
});

WebSocket.prototype.addEventListener = addEventListener;
WebSocket.prototype.removeEventListener = removeEventListener;

module.exports = WebSocket;

/**
 * Initialize a WebSocket client.
 *
 * @param {WebSocket} websocket The client to initialize
 * @param {(String|URL)} address The URL to which to connect
 * @param {Array} protocols The subprotocols
 * @param {Object} [options] Connection options
 * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether any
 *     of the `'message'`, `'ping'`, and `'pong'` events can be emitted multiple
 *     times in the same tick
 * @param {Boolean} [options.autoPong=true] Specifies whether or not to
 *     automatically send a pong in response to a ping
 * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to wait
 *     for the closing handshake to finish after `websocket.close()` is called
 * @param {Function} [options.finishRequest] A function which can be used to
 *     customize the headers of each http request before it is sent
 * @param {Boolean} [options.followRedirects=false] Whether or not to follow
 *     redirects
 * @param {Function} [options.generateMask] The function used to generate the
 *     masking key
 * @param {Number} [options.handshakeTimeout] Timeout in milliseconds for the
 *     handshake request
 * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
 *     buffered data chunks
 * @param {Number} [options.maxFragments=16384] The maximum number of message
 *     fragments
 * @param {Number} [options.maxPayload=104857600] The maximum allowed message
 *     size
 * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
 *     pending automatic pongs
 * @param {Number} [options.maxRedirects=10] The maximum number of redirects
 *     allowed
 * @param {String} [options.origin] Value of the `Origin` or
 *     `Sec-WebSocket-Origin` header
 * @param {(Boolean|Object)} [options.perMessageDeflate=true] Enable/disable
 *     permessage-deflate
 * @param {Number} [options.protocolVersion=13] Value of the
 *     `Sec-WebSocket-Version` header
 * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
 *     not to skip UTF-8 validation for text and close messages
 * @return {Object} The resolved options object used for initialization
 * @private
 */
function initAsClient(websocket, address, protocols, options) {
  const opts = {
    allowSynchronousEvents: true,
    autoPong: true,
    closeTimeout: CLOSE_TIMEOUT,
    protocolVersion: protocolVersions[1],
    maxBufferedChunks: 256 * 1024,
    maxFragments: 16 * 1024,
    maxPayload: 100 * 1024 * 1024,
    maxPendingAutoPongs: 60,
    skipUTF8Validation: false,
    perMessageDeflate: true,
    followRedirects: false,
    maxRedirects: 10,
    ...options,
    socketPath: undefined,
    hostname: undefined,
    protocol: undefined,
    protocols: undefined,
    timeout: undefined,
    method: 'GET',
    host: undefined,
    path: undefined,
    port: undefined
  };

  if (!protocolVersions.includes(opts.protocolVersion)) {
    throw new RangeError(
      `Unsupported protocol version: ${opts.protocolVersion} ` +
        `(supported versions: ${protocolVersions.join(', ')})`
    );
  }

  let parsedUrl;

  if (address instanceof URL) {
    parsedUrl = address;
  } else {
    try {
      parsedUrl = new URL(address);
    } catch {
      throw new SyntaxError(`Invalid URL: ${address}`);
    }
  }

  if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
    parsedUrl = new URL(parsedUrl);
    parsedUrl.protocol = parsedUrl.protocol === 'http:' ? 'ws:' : 'wss:';
  }

  websocket._url = parsedUrl.href;

  const isSecure = parsedUrl.protocol === 'wss:';
  const isIpcUrl = parsedUrl.protocol === 'ws+unix:';
  let invalidUrlMessage;

  if (parsedUrl.protocol !== 'ws:' && !isSecure && !isIpcUrl) {
    invalidUrlMessage =
      'The URL\'s protocol must be one of "ws:", "wss:", ' +
      '"http:", "https:", or "ws+unix:"';
  } else if (isIpcUrl && !parsedUrl.pathname) {
    invalidUrlMessage = "The URL's pathname is empty";
  } else if (parsedUrl.hash) {
    invalidUrlMessage = 'The URL contains a fragment identifier';
  }

  if (invalidUrlMessage) {
    const err = new SyntaxError(invalidUrlMessage);

    if (websocket._redirects === 0) {
      throw err;
    } else {
      emitErrorAndClose(websocket, err);
      return;
    }
  }

  const defaultPort = isSecure ? 443 : 80;
  const key = randomBytes(16).toString('base64');
  const request = isSecure ? https.request : http.request;
  const protocolSet = new Set();
  let perMessageDeflate;

  opts.createConnection =
    opts.createConnection || (isSecure ? tlsConnect : netConnect);
  opts.defaultPort = opts.defaultPort || defaultPort;
  opts.port = parsedUrl.port || defaultPort;
  opts.host = parsedUrl.hostname.startsWith('[')
    ? parsedUrl.hostname.slice(1, -1)
    : parsedUrl.hostname;
  opts.headers = {
    ...opts.headers,
    'Sec-WebSocket-Version': opts.protocolVersion,
    'Sec-WebSocket-Key': key,
    Connection: 'Upgrade',
    Upgrade: 'websocket'
  };
  opts.path = parsedUrl.pathname + parsedUrl.search;
  opts.timeout = opts.handshakeTimeout;

  if (opts.perMessageDeflate) {
    perMessageDeflate = new PerMessageDeflate({
      ...opts.perMessageDeflate,
      isServer: false,
      maxPayload: opts.maxPayload
    });
    opts.headers['Sec-WebSocket-Extensions'] = format({
      [PerMessageDeflate.extensionName]: perMessageDeflate.offer()
    });
  }
  if (protocols.length) {
    for (const protocol of protocols) {
      if (
        typeof protocol !== 'string' ||
        !subprotocolRegex.test(protocol) ||
        protocolSet.has(protocol)
      ) {
        throw new SyntaxError(
          'An invalid or duplicated subprotocol was specified'
        );
      }

      protocolSet.add(protocol);
    }

    opts.headers['Sec-WebSocket-Protocol'] = protocols.join(',');
  }
  if (opts.origin) {
    if (opts.protocolVersion < 13) {
      opts.headers['Sec-WebSocket-Origin'] = opts.origin;
    } else {
      opts.headers.Origin = opts.origin;
    }
  }
  if (parsedUrl.username || parsedUrl.password) {
    const username = querystring.unescape(parsedUrl.username);
    const password = querystring.unescape(parsedUrl.password);

    opts.auth = `${username}:${password}`;
  }

  if (isIpcUrl) {
    const i = opts.path.indexOf(':');

    if (i === -1) {
      opts.socketPath = opts.path;
      opts.path = '';
    } else {
      opts.socketPath = opts.path.slice(0, i);
      opts.path = opts.path.slice(i + 1);
    }
  }

  let req;

  if (opts.followRedirects) {
    if (websocket._redirects === 0) {
      websocket._originalIpc = isIpcUrl;
      websocket._originalSecure = isSecure;
      websocket._originalHostOrSocketPath = isIpcUrl
        ? opts.socketPath
        : parsedUrl.host;

      const headers = options && options.headers;

      //
      // Shallow copy the user provided options so that headers can be changed
      // without mutating the original object.
      //
      options = { ...options, headers: {} };

      if (headers) {
        for (const [key, value] of Object.entries(headers)) {
          options.headers[key.toLowerCase()] = value;
        }
      }
    } else if (websocket.listenerCount('redirect') === 0) {
      const isSameHost = isIpcUrl
        ? websocket._originalIpc
          ? opts.socketPath === websocket._originalHostOrSocketPath
          : false
        : websocket._originalIpc
          ? false
          : parsedUrl.host === websocket._originalHostOrSocketPath;

      if (!isSameHost || (websocket._originalSecure && !isSecure)) {
        //
        // Match curl 7.77.0 behavior and drop the following headers. These
        // headers are also dropped when following a redirect to a subdomain.
        //
        delete opts.headers.authorization;
        delete opts.headers.cookie;

        if (!isSameHost) delete opts.headers.host;

        opts.auth = undefined;
      }
    }

    //
    // Match curl 7.77.0 behavior and make the first `Authorization` header win.
    // If the `Authorization` header is set, then there is nothing to do as it
    // will take precedence.
    //
    if (opts.auth && !options.headers.authorization) {
      options.headers.authorization =
        'Basic ' + Buffer.from(opts.auth).toString('base64');
    }

    try {
      req = websocket._req = request(opts);
    } catch (err) {
      if (websocket._redirects === 0) throw err;

      //
      // The request is created in a listener of the `'response'` event when
      // following a redirect. Emit the error instead of throwing it as it could
      // not be caught otherwise.
      //
      emitErrorAndClose(websocket, err);
      return;
    }

    if (websocket._redirects) {
      //
      // Unlike what is done for the `'upgrade'` event, no early exit is
      // triggered here if the user calls `websocket.close()` or
      // `websocket.terminate()` from a listener of the `'redirect'` event. This
      // is because the user can also call `request.destroy()` with an error
      // before calling `websocket.close()` or `websocket.terminate()` and this
      // would result in an error being emitted on the `request` object with no
      // `'error'` event listeners attached.
      //
      websocket.emit('redirect', websocket.url, req);
    }
  } else {
    req = websocket._req = request(opts);
  }

  if (opts.timeout) {
    req.on('timeout', () => {
      abortHandshake(websocket, req, 'Opening handshake has timed out');
    });
  }

  req.on('error', (err) => {
    if (req === null || req[kAborted]) return;

    req = websocket._req = null;
    emitErrorAndClose(websocket, err);
  });

  req.on('information', (info) => {
    if (req[kAborted]) return;

    abortHandshake(
      websocket,
      req,
      `Unexpected server response: ${info.statusCode}`
    );
  });

  req.on('response', (res) => {
    if (req[kAborted]) return;

    const location = res.headers.location;
    const statusCode = res.statusCode;

    if (
      location &&
      opts.followRedirects &&
      statusCode >= 300 &&
      statusCode < 400
    ) {
      if (++websocket._redirects > opts.maxRedirects) {
        abortHandshake(websocket, req, 'Maximum redirects exceeded');
        return;
      }

      req.abort();

      let addr;

      try {
        addr = new URL(location, address);
      } catch (e) {
        const err = new SyntaxError(`Invalid URL: ${location}`);
        emitErrorAndClose(websocket, err);
        return;
      }

      initAsClient(websocket, addr, protocols, options);
    } else if (!websocket.emit('unexpected-response', req, res)) {
      abortHandshake(
        websocket,
        req,
        `Unexpected server response: ${res.statusCode}`
      );
    }
  });

  req.on('upgrade', (res, socket, head) => {
    if (req[kAborted]) return;

    websocket.emit('upgrade', res);

    //
    // The user may have closed the connection from a listener of the
    // `'upgrade'` event.
    //
    if (websocket.readyState !== WebSocket.CONNECTING) return;

    req = websocket._req = null;

    const upgrade = res.headers.upgrade;

    if (upgrade === undefined || upgrade.toLowerCase() !== 'websocket') {
      abortHandshake(websocket, socket, 'Invalid Upgrade header');
      return;
    }

    const digest = createHash('sha1')
      .update(key + GUID)
      .digest('base64');

    if (res.headers['sec-websocket-accept'] !== digest) {
      abortHandshake(websocket, socket, 'Invalid Sec-WebSocket-Accept header');
      return;
    }

    const serverProt = res.headers['sec-websocket-protocol'];
    let protError;

    if (serverProt !== undefined) {
      if (!protocolSet.size) {
        protError = 'Server sent a subprotocol but none was requested';
      } else if (!protocolSet.has(serverProt)) {
        protError = 'Server sent an invalid subprotocol';
      }
    } else if (protocolSet.size) {
      protError = 'Server sent no subprotocol';
    }

    if (protError) {
      abortHandshake(websocket, socket, protError);
      return;
    }

    if (serverProt) websocket._protocol = serverProt;

    const secWebSocketExtensions = res.headers['sec-websocket-extensions'];

    if (secWebSocketExtensions !== undefined) {
      if (!perMessageDeflate) {
        const message =
          'Server sent a Sec-WebSocket-Extensions header but no extension ' +
          'was requested';
        abortHandshake(websocket, socket, message);
        return;
      }

      let extensions;

      try {
        extensions = parse(secWebSocketExtensions);
      } catch (err) {
        const message = 'Invalid Sec-WebSocket-Extensions header';
        abortHandshake(websocket, socket, message);
        return;
      }

      const extensionNames = Object.keys(extensions);

      if (
        extensionNames.length !== 1 ||
        extensionNames[0] !== PerMessageDeflate.extensionName
      ) {
        const message = 'Server indicated an extension that was not requested';
        abortHandshake(websocket, socket, message);
        return;
      }

      try {
        perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
      } catch (err) {
        const message = 'Invalid Sec-WebSocket-Extensions header';
        abortHandshake(websocket, socket, message);
        return;
      }

      websocket._extensions[PerMessageDeflate.extensionName] =
        perMessageDeflate;
    }

    websocket.setSocket(socket, head, {
      allowSynchronousEvents: opts.allowSynchronousEvents,
      generateMask: opts.generateMask,
      maxBufferedChunks: opts.maxBufferedChunks,
      maxFragments: opts.maxFragments,
      maxPayload: opts.maxPayload,
      skipUTF8Validation: opts.skipUTF8Validation
    });
  });

  if (opts.finishRequest) {
    opts.finishRequest(req, websocket);
  } else {
    req.end();
  }

  return opts;
}

/**
 * Emit the `'error'` and `'close'` events.
 *
 * @param {WebSocket} websocket The WebSocket instance
 * @param {Error} err The error to emit
 * @private
 */
function emitErrorAndClose(websocket, err) {
  websocket._readyState = WebSocket.CLOSING;
  //
  // The following assignment is practically useless and is done only for
  // consistency.
  //
  websocket._errorEmitted = true;
  websocket.emit('error', err);
  websocket.emitClose();
}

/**
 * Create a `net.Socket` and initiate a connection.
 *
 * @param {Object} options Connection options
 * @return {net.Socket} The newly created socket used to start the connection
 * @private
 */
function netConnect(options) {
  options.path = options.socketPath;
  return net.connect(options);
}

/**
 * Create a `tls.TLSSocket` and initiate a connection.
 *
 * @param {Object} options Connection options
 * @return {tls.TLSSocket} The newly created socket used to start the connection
 * @private
 */
function tlsConnect(options) {
  options.path = undefined;

  if (!options.servername && options.servername !== '') {
    options.servername = net.isIP(options.host) ? '' : options.host;
  }

  return tls.connect(options);
}

/**
 * Abort the handshake and emit an error.
 *
 * @param {WebSocket} websocket The WebSocket instance
 * @param {(http.ClientRequest|net.Socket|tls.Socket)} stream The request to
 *     abort or the socket to destroy
 * @param {String} message The error message
 * @private
 */
function abortHandshake(websocket, stream, message) {
  websocket._readyState = WebSocket.CLOSING;

  const err = new Error(message);
  Error.captureStackTrace(err, abortHandshake);

  if (stream.setHeader) {
    stream[kAborted] = true;
    stream.abort();

    if (stream.socket && !stream.socket.destroyed) {
      //
      // On Node.js >= 14.3.0 `request.abort()` does not destroy the socket if
      // called after the request completed. See
      // https://github.com/websockets/ws/issues/1869.
      //
      stream.socket.destroy();
    }

    process.nextTick(emitErrorAndClose, websocket, err);
  } else {
    stream.destroy(err);
    stream.once('error', websocket.emit.bind(websocket, 'error'));
    stream.once('close', websocket.emitClose.bind(websocket));
  }
}

/**
 * Handle cases where the `ping()`, `pong()`, or `send()` methods are called
 * when the `readyState` attribute is `CLOSING` or `CLOSED`.
 *
 * @param {WebSocket} websocket The WebSocket instance
 * @param {*} [data] The data to send
 * @param {Function} [cb] Callback
 * @private
 */
function sendAfterClose(websocket, data, cb) {
  if (data) {
    const length = isBlob(data) ? data.size : toBuffer(data).length;

    //
    // The `_bufferedAmount` property is used only when the peer is a client and
    // the opening handshake fails. Under these circumstances, in fact, the
    // `setSocket()` method is not called, so the `_socket` and `_sender`
    // properties are set to `null`.
    //
    if (websocket._socket) websocket._sender._bufferedBytes += length;
    else websocket._bufferedAmount += length;
  }

  if (cb) {
    const err = new Error(
      `WebSocket is not open: readyState ${websocket.readyState} ` +
        `(${readyStates[websocket.readyState]})`
    );
    process.nextTick(cb, err);
  }
}

/**
 * The listener of the `Receiver` `'conclude'` event.
 *
 * @param {Number} code The status code
 * @param {Buffer} reason The reason for closing
 * @private
 */
function receiverOnConclude(code, reason) {
  const websocket = this[kWebSocket];

  websocket._closeFrameReceived = true;
  websocket._closeCode = code;

  //
  // The reason is a view into the buffer the socket delivered. Copy it so that
  // the `WebSocket` does not keep that buffer alive. The copy is not pooled
  // because a pooled one would keep the pool alive in the same way.
  //
  if (reason.length === 0) {
    websocket._closeMessage = EMPTY_BUFFER;
  } else {
    websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
    websocket._closeMessage.set(reason);
  }

  if (websocket._socket[kWebSocket] === undefined) return;

  websocket._socket.removeListener('data', socketOnData);
  process.nextTick(resume, websocket._socket);

  if (code === 1005) websocket.close();
  else websocket.close(code, reason);
}

/**
 * The listener of the `Receiver` `'drain'` event.
 *
 * @private
 */
function receiverOnDrain() {
  const websocket = this[kWebSocket];

  if (!websocket.isPaused) websocket._socket.resume();
}

/**
 * The listener of the `Receiver` `'error'` event.
 *
 * @param {(RangeError|Error)} err The emitted error
 * @private
 */
function receiverOnError(err) {
  const websocket = this[kWebSocket];

  if (websocket._socket[kWebSocket] !== undefined) {
    websocket._socket.removeListener('data', socketOnData);

    //
    // On Node.js < 14.0.0 the `'error'` event is emitted synchronously. See
    // https://github.com/websockets/ws/issues/1940.
    //
    process.nextTick(resume, websocket._socket);

    websocket.close(err[kStatusCode]);
  }

  if (!websocket._errorEmitted) {
    websocket._errorEmitted = true;
    websocket.emit('error', err);
  }
}

/**
 * The listener of the `Receiver` `'finish'` event.
 *
 * @private
 */
function receiverOnFinish() {
  this[kWebSocket].emitClose();
}

/**
 * The listener of the `Receiver` `'message'` event.
 *
 * @param {Buffer|ArrayBuffer|Buffer[])} data The message
 * @param {Boolean} isBinary Specifies whether the message is binary or not
 * @private
 */
function receiverOnMessage(data, isBinary) {
  this[kWebSocket].emit('message', data, isBinary);
}

/**
 * The listener of the `Receiver` `'ping'` event.
 *
 * @param {Buffer} data The data included in the ping frame
 * @private
 */
function receiverOnPing(data) {
  const websocket = this[kWebSocket];

  if (websocket._autoPong && websocket.readyState === WebSocket.OPEN) {
    if (
      websocket._maxPendingAutoPongs > 0 &&
      websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs
    ) {
      websocket.terminate();
    } else {
      websocket._pendingAutoPongs++;
      websocket.pong(data, !this._isServer, websocket._autoPongComplete);
    }
  }

  websocket.emit('ping', data);
}

/**
 * The callback for automatic pong responses.
 *
 * @param {WebSocket} websocket The WebSocket instance
 * @private
 */
function autoPongComplete(websocket) {
  websocket._pendingAutoPongs--;
}

/**
 * The listener of the `Receiver` `'pong'` event.
 *
 * @param {Buffer} data The data included in the pong frame
 * @private
 */
function receiverOnPong(data) {
  this[kWebSocket].emit('pong', data);
}

/**
 * Resume a readable stream
 *
 * @param {Readable} stream The readable stream
 * @private
 */
function resume(stream) {
  stream.resume();
}

/**
 * The `Sender` error event handler.
 *
 * @param {Error} err The error
 * @private
 */
function senderOnError(err) {
  const websocket = this[kWebSocket];

  if (websocket.readyState === WebSocket.CLOSED) return;
  if (websocket.readyState === WebSocket.OPEN) {
    websocket._readyState = WebSocket.CLOSING;
    setCloseTimer(websocket);
  }

  //
  // `socket.end()` is used instead of `socket.destroy()` to allow the other
  // peer to finish sending queued data. There is no need to set a timer here
  // because `CLOSING` means that it is already set or not needed.
  //
  this._socket.end();

  if (!websocket._errorEmitted) {
    websocket._errorEmitted = true;
    websocket.emit('error', err);
  }
}

/**
 * Set a timer to destroy the underlying raw socket of a WebSocket.
 *
 * @param {WebSocket} websocket The WebSocket instance
 * @private
 */
function setCloseTimer(websocket) {
  websocket._closeTimer = setTimeout(
    websocket._socket.destroy.bind(websocket._socket),
    websocket._closeTimeout
  );
}

/**
 * The listener of the socket `'close'` event.
 *
 * @private
 */
function socketOnClose() {
  const websocket = this[kWebSocket];

  this.removeListener('close', socketOnClose);
  this.removeListener('data', socketOnData);
  this.removeListener('end', socketOnEnd);

  websocket._readyState = WebSocket.CLOSING;

  //
  // The close frame might not have been received or the `'end'` event emitted,
  // for example, if the socket was destroyed due to an error. Ensure that the
  // `receiver` stream is closed after writing any remaining buffered data to
  // it. If the readable side of the socket is in flowing mode then there is no
  // buffered data as everything has been already written. If instead, the
  // socket is paused, any possible buffered data will be read as a single
  // chunk.
  //
  if (
    !this._readableState.endEmitted &&
    !websocket._closeFrameReceived &&
    !websocket._receiver._writableState.errorEmitted &&
    this._readableState.length !== 0
  ) {
    const chunk = this.read(this._readableState.length);

    websocket._receiver.write(chunk);
  }

  websocket._receiver.end();

  this[kWebSocket] = undefined;

  clearTimeout(websocket._closeTimer);

  if (
    websocket._receiver._writableState.finished ||
    websocket._receiver._writableState.errorEmitted
  ) {
    websocket.emitClose();
  } else {
    websocket._receiver.on('error', receiverOnFinish);
    websocket._receiver.on('finish', receiverOnFinish);
  }
}

/**
 * The listener of the socket `'data'` event.
 *
 * @param {Buffer} chunk A chunk of data
 * @private
 */
function socketOnData(chunk) {
  if (!this[kWebSocket]._receiver.write(chunk)) {
    this.pause();
  }
}

/**
 * The listener of the socket `'end'` event.
 *
 * @private
 */
function socketOnEnd() {
  const websocket = this[kWebSocket];

  websocket._readyState = WebSocket.CLOSING;
  websocket._receiver.end();
  this.end();
}

/**
 * The listener of the socket `'error'` event.
 *
 * @private
 */
function socketOnError() {
  const websocket = this[kWebSocket];

  this.removeListener('error', socketOnError);
  this.on('error', NOOP);

  if (websocket) {
    websocket._readyState = WebSocket.CLOSING;
    this.destroy();
  }
}


/***/ },

/***/ 181
(module) {

module.exports = require("buffer");

/***/ },

/***/ 982
(module) {

module.exports = require("crypto");

/***/ },

/***/ 434
(module) {

module.exports = require("events");

/***/ },

/***/ 611
(module) {

module.exports = require("http");

/***/ },

/***/ 692
(module) {

module.exports = require("https");

/***/ },

/***/ 278
(module) {

module.exports = require("net");

/***/ },

/***/ 480
(module) {

module.exports = require("querystring");

/***/ },

/***/ 203
(module) {

module.exports = require("stream");

/***/ },

/***/ 756
(module) {

module.exports = require("tls");

/***/ },

/***/ 16
(module) {

module.exports = require("url");

/***/ },

/***/ 23
(module) {

module.exports = require("util");

/***/ },

/***/ 106
(module) {

module.exports = require("zlib");

/***/ },

/***/ 617
(module) {

if(typeof bufferutil === 'undefined') { var e = new Error("Cannot find module 'bufferutil'"); e.code = 'MODULE_NOT_FOUND'; throw e; }

module.exports = bufferutil;

/***/ },

/***/ 450
(module) {

if(typeof utf-8-validate === 'undefined') { var e = new Error("Cannot find module 'utf-8-validate'"); e.code = 'MODULE_NOT_FOUND'; throw e; }

module.exports = utf-8-validate;

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/compat get default export */
/******/ 	(() => {
/******/ 		// getDefaultExport function for compatibility with non-harmony modules
/******/ 		__webpack_require__.n = (module) => {
/******/ 			var getter = module && module.__esModule ?
/******/ 				() => (module['default']) :
/******/ 				() => (module);
/******/ 			__webpack_require__.d(getter, { a: getter });
/******/ 			return getter;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/create fake namespace object */
/******/ 	(() => {
/******/ 		var getProto = Object.getPrototypeOf ? (obj) => (Object.getPrototypeOf(obj)) : (obj) => (obj.__proto__);
/******/ 		var leafPrototypes;
/******/ 		// create a fake namespace object
/******/ 		// mode & 1: value is a module id, require it
/******/ 		// mode & 2: merge all properties of value into the ns
/******/ 		// mode & 4: return value when already ns object
/******/ 		// mode & 16: return value when it's Promise-like
/******/ 		// mode & 8|1: behave like require
/******/ 		__webpack_require__.t = function(value, mode) {
/******/ 			if(mode & 1) value = this(value);
/******/ 			if(mode & 8) return value;
/******/ 			if(typeof value === 'object' && value) {
/******/ 				if((mode & 4) && value.__esModule) return value;
/******/ 				if((mode & 16) && typeof value.then === 'function') return value;
/******/ 			}
/******/ 			var ns = Object.create(null);
/******/ 			__webpack_require__.r(ns);
/******/ 			var def = {};
/******/ 			leafPrototypes = leafPrototypes || [null, getProto({}), getProto([]), getProto(getProto)];
/******/ 			for(var current = mode & 2 && value; (typeof current == 'object' || typeof current == 'function') && !~leafPrototypes.indexOf(current); current = getProto(current)) {
/******/ 				Object.getOwnPropertyNames(current).forEach((key) => (def[key] = () => (value[key])));
/******/ 			}
/******/ 			def['default'] = () => (value);
/******/ 			__webpack_require__.d(ns, def);
/******/ 			return ns;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/

;// external "process"
const external_process_namespaceObject = require("process");
var external_process_default = /*#__PURE__*/__webpack_require__.n(external_process_namespaceObject);
;// external "path"
const external_path_namespaceObject = require("path");
var external_path_default = /*#__PURE__*/__webpack_require__.n(external_path_namespaceObject);
;// external "fs"
const external_fs_namespaceObject = require("fs");
var external_fs_default = /*#__PURE__*/__webpack_require__.n(external_fs_namespaceObject);
;// external "electron"
const external_electron_namespaceObject = require("electron");
var external_electron_default = /*#__PURE__*/__webpack_require__.n(external_electron_namespaceObject);
;// ./main/Errors.js
class BaseError extends Error {
    constructor(name, wrapErr, message, args) {
        super();
        if (args) {
            for (let key in args) {
                message += " " + key + "=" + args[key];
            }
        }
        if (wrapErr) {
            message += "\n" + wrapErr;
        }
        this.name = name;
        this.message = message;
        if (wrapErr) {
            this.stack = wrapErr.stack;
        }
    }
}
class ReadError extends BaseError {
    constructor(wrapErr, message, args) {
        super("ReadError", wrapErr, message, args);
    }
}
class WriteError extends BaseError {
    constructor(wrapErr, message, args) {
        super("WriteError", wrapErr, message, args);
    }
}
class ParseError extends BaseError {
    constructor(wrapErr, message, args) {
        super("ParseError", wrapErr, message, args);
    }
}
class RequestError extends BaseError {
    constructor(wrapErr, message, args) {
        super("RequestError", wrapErr, message, args);
    }
}
class ExecError extends BaseError {
    constructor(wrapErr, message, args) {
        super("ExecError", wrapErr, message, args);
    }
}
class ProcessError extends BaseError {
    constructor(wrapErr, message, args) {
        super("ProcessError", wrapErr, message, args);
    }
}

;// external "child_process"
const external_child_process_namespaceObject = require("child_process");
var external_child_process_default = /*#__PURE__*/__webpack_require__.n(external_child_process_namespaceObject);
;// ./main/Utils.js
/* unused harmony import specifier */ var Errors;
/* unused harmony import specifier */ var fs;





function exec(path, ...args) {
    return new Promise((resolve) => {
        external_child_process_default().execFile(path, args, (err, stdout, stderr) => {
            if (err) {
                err = new ExecError(err, "Utils: Exec error", { path: path, args: args, stdout: stdout, stderr: stderr });
            }
            resolve({
                stdout: stdout,
                stderr: stderr,
                error: err,
            });
        });
    });
}
function fileExists(path) {
    return new Promise((resolve) => {
        fs.stat(path, (err, stat) => {
            if (!err) {
                resolve(true);
            }
            else {
                resolve(false);
            }
        });
    });
}
function fileSize(path) {
    return new Promise((resolve) => {
        fs.stat(path, (err, stat) => {
            if (err || !stat) {
                resolve(0);
            }
            resolve(stat.size || 0);
        });
    });
}
function fileDelete(path) {
    return new Promise((resolve, reject) => {
        fs.exists(path, (exists) => {
            if (!exists) {
                resolve();
                return;
            }
            fs.unlink(path, (err) => {
                if (err) {
                    err = new Errors.WriteError(err, "Utils: Failed to delete file", { path: path });
                    reject(err);
                    return;
                }
                resolve();
            });
        });
    });
}
function fileRead(path) {
    return new Promise((resolve, reject) => {
        external_fs_default().readFile(path, "utf-8", (err, data) => {
            if (err) {
                err = new ReadError(err, "Utils: Failed to read file", { path: path });
                reject(err);
                return;
            }
            resolve(data);
        });
    });
}
function fileWrite(path, data) {
    return new Promise((resolve, reject) => {
        fs.writeFile(path, data, (err) => {
            if (err) {
                err = new Errors.WriteError(err, "Utils: Failed to write file", { path: path });
                reject(err);
                return;
            }
            resolve();
        });
    });
}
function fileRename(src, dst) {
    return new Promise((resolve, reject) => {
        let attempt = 0;
        let rename = () => {
            external_fs_default().rename(src, dst, (err) => {
                if (!err) {
                    resolve();
                    return;
                }
                if ((external_process_default()).platform === "win32" && attempt < 20 && (err.code === "EPERM" || err.code === "EACCES" ||
                    err.code === "EBUSY")) {
                    attempt += 1;
                    setTimeout(rename, attempt * 5);
                    return;
                }
                reject(err);
            });
        };
        rename();
    });
}
async function fileWriteAtomic(pth, data) {
    let tmpPth = pth + "." + uuidRand() + uuidRand() + ".tmp";
    try {
        let file = await external_fs_default().promises.open(tmpPth, "wx", 0o600);
        try {
            await file.writeFile(data);
            await file.sync();
        }
        finally {
            await file.close();
        }
        await fileRename(tmpPth, pth);
    }
    catch (err) {
        try {
            await external_fs_default().promises.unlink(tmpPth);
        }
        catch { }
        throw new WriteError(err, "Utils: Failed to write file", { path: pth });
    }
}
function encryptAvailable() {
    try {
        return external_electron_default().safeStorage.isEncryptionAvailable();
    }
    catch (err) {
        return false;
    }
}
function encryptString(decData) {
    return external_electron_default().safeStorage.encryptString(decData).toString("base64");
}
function decryptString(encData) {
    return external_electron_default().safeStorage.decryptString(Buffer.from(encData, "base64"));
}
function uuid() {
    return (+new Date() + Math.floor(Math.random() * 999999)).toString(36);
}
function uuidRand() {
    let id = "";
    for (let i = 0; i < 4; i++) {
        id += Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
    }
    return id;
}
function openLink(url) {
    let u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
        return false;
    }
    if (!u.hostname) {
        return false;
    }
    if (u.port && Number.isNaN(u.port)) {
        return false;
    }
    let urlParsed = u.protocol + "//" + u.hostname;
    if (u.port) {
        urlParsed += ":" + u.port;
    }
    if (u.pathname) {
        urlParsed += u.pathname;
    }
    if (u.search) {
        urlParsed += u.search;
    }
    if (u.hash) {
        urlParsed += u.hash;
    }
    if ((external_process_default()).platform === "linux") {
        external_child_process_default().execFile("xdg-open", [urlParsed], (err) => {
            if (err) {
                external_electron_default().shell.openExternal(urlParsed);
            }
        });
    }
    else {
        external_electron_default().shell.openExternal(urlParsed);
    }
    return true;
}

;// external "os"
const external_os_namespaceObject = require("os");
var external_os_default = /*#__PURE__*/__webpack_require__.n(external_os_namespaceObject);
;// ./main/Constants.js




let unix = false;
const webHost = "http://127.0.0.1:9770";
const webWsHost = "ws://127.0.0.1:9770";
const platform = external_os_default().platform();
const hostname = external_os_default().hostname();
const smAppService = false;
const logPath = external_path_default().join(external_electron_default().app.getPath("userData"), "pritunl.log");
let mainWindow;
let production = (external_process_default().argv.indexOf("--dev") === -1);
let devTools = (external_process_default().argv.indexOf("--dev-tools") !== -1);
let flatpak = (external_process_default()).env.FLATPAK_MODE === "true";
const flatpakId = (external_process_default()).env.FLATPAK_ID || "com.pritunl.client";
const flatpakRunDir = external_path_default().join((external_process_default()).env.XDG_RUNTIME_DIR || "", "app", flatpakId);
let flatpakError = "";
if (flatpak && !(external_process_default()).env.XDG_RUNTIME_DIR) {
    flatpakError = "XDG_RUNTIME_DIR not defined in flatpak mode";
}
const unixPath = flatpak ?
    external_path_default().join(flatpakRunDir, "pritunl.sock") :
    external_path_default().join((external_path_default()).sep, "var", "run", "pritunl.sock");
const unixWsHost = "ws+unix://" + unixPath + ":";
let winDrive = "C:\\";
let systemDrv = (external_process_default()).env.SYSTEMDRIVE;
if (systemDrv) {
    winDrive = systemDrv + "\\";
}
if ((external_process_default()).platform === "linux" || (external_process_default()).platform === "darwin") {
    unix = true;
}
let authPath = "";
if ((external_process_default()).platform === "win32") {
    authPath = external_path_default().join(winDrive, "ProgramData", "Pritunl", "auth");
}
else if (flatpak) {
    authPath = external_path_default().join(flatpakRunDir, "pritunl.auth");
}
else {
    authPath = external_path_default().join((external_path_default()).sep, "var", "run", "pritunl.auth");
}
function setMainWindow(mainWin) {
    mainWindow = mainWin;
}

;// ./main/Logger.js



function push(level, err) {
    if (!err) {
        err = "Undefined error";
    }
    let time = new Date();
    let msg = err.message || err;
    msg = "[" + time.getFullYear() + "-" + (time.getMonth() + 1) + "-" +
        time.getDate() + " " + time.getHours() + ":" + time.getMinutes() + ":" +
        time.getSeconds() + "][" + level + "] " + msg + "\n" + (err.stack || "");
    msg = msg.trim();
    let pth = logPath;
    external_fs_default().stat(pth, (err, stat) => {
        if (stat && stat.size > 200000) {
            external_fs_default().unlink(pth, () => {
                external_fs_default().appendFile(pth, msg + "\n", (err) => {
                    if (err) {
                        err = new WriteError(err, "Logger: Failed to write log", { log_path: pth });
                        console.error(err);
                    }
                });
            });
        }
        else {
            external_fs_default().appendFile(pth, msg + "\n", (err) => {
                if (err) {
                    err = new WriteError(err, "Logger: Failed to write log", { log_path: pth });
                    console.error(err);
                }
            });
        }
    });
}
function info(err) {
    push("INFO", err);
}
function warning(err) {
    push("WARN", err);
}
function error(err) {
    push("ERROR", err);
}

// EXTERNAL MODULE: ./node_modules/ws/lib/stream.js
var stream = __webpack_require__(497);
// EXTERNAL MODULE: ./node_modules/ws/lib/extension.js
var extension = __webpack_require__(52);
// EXTERNAL MODULE: ./node_modules/ws/lib/permessage-deflate.js
var permessage_deflate = __webpack_require__(361);
// EXTERNAL MODULE: ./node_modules/ws/lib/receiver.js
var receiver = __webpack_require__(72);
// EXTERNAL MODULE: ./node_modules/ws/lib/sender.js
var sender = __webpack_require__(120);
// EXTERNAL MODULE: ./node_modules/ws/lib/subprotocol.js
var subprotocol = __webpack_require__(263);
// EXTERNAL MODULE: ./node_modules/ws/lib/websocket.js
var websocket = __webpack_require__(82);
// EXTERNAL MODULE: ./node_modules/ws/lib/websocket-server.js
var websocket_server = __webpack_require__(164);
;// ./node_modules/ws/wrapper.mjs











/* harmony default export */ const wrapper = (websocket);

;// ./main/Auth.js


let token = '';
function _load() {
    external_fs_default().readFile(authPath, 'utf-8', (err, data) => {
        if (err || !data) {
            setTimeout(() => {
                _load();
            }, 100);
            return;
        }
        token = data.trim();
        setTimeout(() => {
            _load();
        }, 3000);
    });
}
function load() {
    return new Promise((resolve, reject) => {
        external_fs_default().readFile(authPath, 'utf-8', (err, data) => {
            if (err || !data) {
                setTimeout(() => {
                    _load();
                }, 100);
                resolve();
                return;
            }
            token = data.trim();
            resolve();
            setTimeout(() => {
                _load();
            }, 3000);
        });
    });
}

// EXTERNAL MODULE: external "http"
var external_http_ = __webpack_require__(611);
var external_http_default = /*#__PURE__*/__webpack_require__.n(external_http_);
// EXTERNAL MODULE: external "https"
var external_https_ = __webpack_require__(692);
var external_https_default = /*#__PURE__*/__webpack_require__.n(external_https_);
;// ./main/Request.js




var DefaultTimeout = 20;
class Response {
    constructor(res) {
        this.response = res;
        this.status = res.statusCode;
        this.message = res.statusMessage;
    }
    get(key) {
        if (this.headers) {
            return this.headers.get(key);
        }
        let curKey = null;
        let headers = new Map();
        for (let item of this.response.rawHeaders) {
            if (curKey) {
                headers.set(curKey, item);
                curKey = null;
            }
            else {
                curKey = item;
            }
        }
        this.headers = headers;
        return this.headers.get(key);
    }
    json() {
        return JSON.parse(this.data || null);
    }
    jsonPassive() {
        try {
            return JSON.parse(this.data || null);
        }
        catch {
            return null;
        }
    }
    string() {
        return this.data;
    }
}
class Request {
    constructor() {
        this.headers = new Map();
    }
    tcp(host) {
        let hosts = host.split("://");
        this.ssl = hosts[0] === "https";
        hosts = hosts[1].split(":");
        if (hosts.length > 1) {
            this.port = parseInt(hosts.pop(), 10);
        }
        else {
            this.port = 80;
        }
        this.hostname = hosts.join(":");
        return this;
    }
    unix(path) {
        this.socketPath = path;
        return this;
    }
    timeout(timeout) {
        this.ttl = timeout * 1000;
    }
    get(path) {
        this.method = "GET";
        this.path = path;
        return this;
    }
    put(path) {
        this.method = "PUT";
        this.path = path;
        return this;
    }
    post(path) {
        this.method = "POST";
        this.path = path;
        return this;
    }
    delete(path) {
        this.method = "DELETE";
        this.path = path;
        return this;
    }
    set(key, value) {
        this.headers.set(key, value);
        return this;
    }
    send(data) {
        if (typeof data === "string") {
            this.data = data;
        }
        else {
            this.headers.set("Content-Type", "application/json");
            this.data = JSON.stringify(data);
        }
        return this;
    }
    parseError(wrapErr, msg) {
        let data = {};
        if (this.ssl !== undefined) {
            data.ssl = this.ssl;
        }
        if (this.hostname) {
            data.hostname = this.hostname;
        }
        if (this.port) {
            data.port = this.port;
        }
        if (this.method) {
            data.method = this.method;
        }
        if (this.path) {
            data.path = this.path;
        }
        if (this.ttl !== undefined) {
            data.ttl = this.ttl;
        }
        return new RequestError(wrapErr, msg, data);
    }
    end() {
        return new Promise((resolve, reject) => {
            try {
                let options = {
                    path: this.path,
                    method: this.method,
                    headers: Object.fromEntries(this.headers)
                };
                if (this.socketPath) {
                    options.socketPath = this.socketPath;
                }
                else {
                    options.hostname = this.hostname;
                    options.port = this.port;
                }
                options.timeout = this.ttl || (DefaultTimeout * 1000);
                let callback = (nodeResp) => {
                    let resp = new Response(nodeResp);
                    nodeResp.on("data", (data) => {
                        if (data) {
                            resp.data = data.toString();
                        }
                    });
                    nodeResp.on("end", () => {
                        resolve(resp);
                    });
                };
                let req;
                if (this.ssl) {
                    req = external_https_default().request(options, callback);
                }
                else {
                    req = external_http_default().request(options, callback);
                }
                req.on("timeout", () => {
                    let err = this.parseError(null, "Request: Timeout error");
                    req.destroy(err);
                    error(err);
                    reject(err);
                });
                req.on("error", (err) => {
                    err = this.parseError(err, "Request:  Client error");
                    error(err);
                    reject(err);
                });
                if (this.data) {
                    req.write(this.data);
                }
                req.end();
            }
            catch (err) {
                err = this.parseError(err, "Request: Exception");
                error(err);
                reject(err);
            }
        });
    }
}

;// ./main/RequestUtils.js
/* unused harmony import specifier */ var Auth;
/* unused harmony import specifier */ var RequestUtils_Request;
/* unused harmony import specifier */ var Constants;



function get(path) {
    let req = new Request();
    if (unix) {
        req.unix(unixPath);
    }
    else {
        req.tcp(webHost);
    }
    req.get(path)
        .set("Auth-Token", token)
        .set("User-Agent", "pritunl");
    return req;
}
function put(path) {
    let req = new RequestUtils_Request.Request();
    if (Constants.unix) {
        req.unix(Constants.unixPath);
    }
    else {
        req.tcp(Constants.webHost);
    }
    req.put(path)
        .set("Auth-Token", Auth.token)
        .set("User-Agent", "pritunl");
    return req;
}
function post(path) {
    let req = new Request();
    if (unix) {
        req.unix(unixPath);
    }
    else {
        req.tcp(webHost);
    }
    req.post(path)
        .set("Auth-Token", token)
        .set("User-Agent", "pritunl");
    return req;
}
function del(path) {
    let req = new RequestUtils_Request.Request();
    if (Constants.unix) {
        req.unix(Constants.unixPath);
    }
    else {
        req.tcp(Constants.webHost);
    }
    req.delete(path)
        .set("Auth-Token", Auth.token)
        .set("User-Agent", "pritunl");
    return req;
}

;// ./app/Errors.js
class Errors_BaseError extends Error {
    constructor(name, wrapErr, message, args) {
        super();
        if (args) {
            for (let key in args) {
                message += " " + key + "=" + args[key];
            }
        }
        if (wrapErr) {
            message += '\n' + wrapErr;
        }
        this.name = name;
        this.message = message;
        if (wrapErr) {
            this.stack = wrapErr.stack;
        }
    }
}
class Errors_ReadError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("ReadError", wrapErr, message, args);
    }
}
class Errors_WriteError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("WriteError", wrapErr, message, args);
    }
}
class Errors_ParseError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("ParseError", wrapErr, message, args);
    }
}
class Errors_RequestError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("RequestError", wrapErr, message, args);
    }
}
class Errors_ExecError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("ExecError", wrapErr, message, args);
    }
}
class UnknownError extends Errors_BaseError {
    constructor(wrapErr, message, args) {
        super("UnknownError", wrapErr, message, args);
    }
}
class UnhandledError extends Errors_BaseError {
    constructor(wrapErr, message, origMessage, origStack) {
        super("UnhandledError", wrapErr, message, {
            message: origMessage,
            stack: origStack,
        });
        this.stack = origStack;
    }
}

;// external "node:fs"
const external_node_fs_namespaceObject = require("node:fs");
;// external "node:fs/promises"
const promises_namespaceObject = require("node:fs/promises");
;// external "node:path"
const external_node_path_namespaceObject = require("node:path");
;// external "node:buffer"
const external_node_buffer_namespaceObject = require("node:buffer");
;// external "node:zlib"
const external_node_zlib_namespaceObject = require("node:zlib");
var external_node_zlib_namespaceObject_0 = /*#__PURE__*/__webpack_require__.t(external_node_zlib_namespaceObject, 2);
;// ./node_modules/tar/dist/esm/server/index.min.js
/* unused harmony import specifier */ var $s;
/* unused harmony import specifier */ var Gs;
/* unused harmony import specifier */ var Ws;
var Ci=Object.defineProperty;var Di=(i,e)=>{for(var t in e)Ci(i,t,{get:e[t],enumerable:!0})};var E=i=>ArrayBuffer.isView(i)&&i[Symbol.toStringTag]==="Uint8Array",rt=i=>Object.prototype.toString.call(i)==="[object ArrayBuffer]",P=i=>typeof i?.size=="number"&&typeof i.stream=="function",Fe=i=>typeof i?.getReader=="function",Li=new TextDecoder("utf-8",{ignoreBOM:!0}),Mi=new TextEncoder,U=i=>{let e=i.length;for(let t=0;t<i.length;t++){let s=i.charCodeAt(t);s<128||(s<2048?e+=1:s>=55296&&s<=56319&&(i.charCodeAt(t+1)&64512)===56320?(e+=2,t++):e+=2)}return e},N=(i,e=0,t=i.length)=>{let s="";for(let n=e;n<t;n++){let r=i[n];if(r>=128)return Li.decode(i.subarray(e,t));s+=String.fromCharCode(r)}return s},Pe=(i,e,t,s)=>{let{written:n}=Mi.encodeInto(i,e.subarray(t,t+s));e.fill(0,t+n,t+s)},ot=(i,e,t)=>{for(let s=0;s<i.length;s++)e[t+s]=i.charCodeAt(s)};var At=(i,e)=>{if(Number.isSafeInteger(i))i<0?Ii(i,e):_i(i,e);else throw Error("cannot encode number outside of javascript safe integer range");return e},_i=(i,e)=>{e[0]=128;for(var t=e.length;t>1;t--)e[t-1]=i&255,i=Math.floor(i/256)},Ii=(i,e)=>{e[0]=255;var t=!1;i=i*-1;for(var s=e.length;s>1;s--){var n=i&255;i=Math.floor(i/256),t?e[s-1]=Nt(n):n===0?e[s-1]=0:(t=!0,e[s-1]=zt(n))}},Tt=i=>{let e=i[0],t=e===128?Hi(i.subarray(1,i.length)):e===255?Bi(i):null;if(t===null)throw Error("invalid base256 encoding");if(!Number.isSafeInteger(t))throw Error("parsed number outside of javascript safe integer range");return t},Bi=i=>{for(var e=i.length,t=0,s=!1,n=e-1;n>-1;n--){var r=Number(i[n]),o;s?o=Nt(r):r===0?o=r:(s=!0,o=zt(r)),o!==0&&(t-=o*Math.pow(256,e-n-1))}return t},Hi=i=>{for(var e=i.length,t=0,s=e-1;s>-1;s--){var n=Number(i[s]);n!==0&&(t+=n*Math.pow(256,e-s-1))}return t},Nt=i=>(255^i)&255,zt=i=>(255^i)+1&255;var W=i=>{let e=i.charCodeAt(0)===47,t=[];for(let r of i.split("/"))r===""||r==="."||(r!==".."?t.push(r):t.length&&t[t.length-1]!==".."?t.pop():e||t.push(r));let s=t.length&&i.charCodeAt(i.length-1)===47,n=t.join("/")+(s?"/":"");return e?"/"+n:n||(i.endsWith("/")?"./":".")},Ue=(...i)=>W(i.filter(e=>e).join("/")),D=i=>{let e=i.length;for(;e>1&&i.charCodeAt(e-1)===47;)e--;let t=i.lastIndexOf("/",e-1);return t===-1?".":t===0?"/":t===1&&i.charCodeAt(0)===47?"//":i.slice(0,t)},Ce=i=>{let e=i.length;for(;e>0&&i.charCodeAt(e-1)===47;)e--;return i.slice(i.lastIndexOf("/",e-1)+1,e)},de=i=>i.charCodeAt(0)===47,C=(...i)=>{let e="";for(let s=i.length-1;s>=0&&!de(e);s--){let n=i[s];n&&(e=e?n+"/"+e:n)}let t=W(e);return t.length>1&&t.endsWith("/")?t.slice(0,-1):t},L=(i,e)=>{let t=C(i).split("/"),s=C(e).split("/");t[t.length-1]||t.pop(),s[s.length-1]||s.pop();let n=0;for(;n<t.length&&n<s.length&&t[n]===s[n];)n++;return[...Array.from({length:t.length-n},()=>".."),...s.slice(n)].join("/")};var at={};Di(at,{code:()=>De,isCode:()=>pe,isName:()=>Gi,name:()=>fe,normalFsTypes:()=>Wi});var pe=i=>fe.has(i),Gi=i=>De.has(i),Wi=new Set(["0","","1","2","3","4","5","6","7","D"]),fe=new Map([["0","File"],["","OldFile"],["1","Link"],["2","SymbolicLink"],["3","CharacterDevice"],["4","BlockDevice"],["5","Directory"],["6","FIFO"],["7","ContiguousFile"],["g","GlobalExtendedHeader"],["x","ExtendedHeader"],["A","SolarisACL"],["D","GNUDumpDir"],["I","Inode"],["K","NextFileHasLongLinkpath"],["L","NextFileHasLongPath"],["M","ContinuationFile"],["N","OldGnuLongPath"],["S","SparseFile"],["V","TapeVolumeHeader"],["X","OldExtendedHeader"]]),De=new Map(Array.from(fe).map(i=>[i[1],i[0]]));var ji=i=>i===void 0||i<0?void 0:i,R=class{cksumValid=!1;needPax=!1;nullBlock=!1;block;path;mode;uid;gid;size;cksum;#e="Unsupported";linkpath;uname;gname;devmaj=0;devmin=0;atime;ctime;mtime;charset;comment;sparse;constructor(e,t=0,s,n){E(e)?this.decode(e,t||0,s,n):e&&this.#t(e)}decode(e,t,s,n){if(t||(t=0),!e||!(e.length>=t+512))throw new Error("need 512 bytes for header");let r=M(e,t+156,1),o=/^[xgXLK]$/.test(r),a=o?void 0:s,c=o?void 0:n;if(this.path=a?.path??M(e,t,100),this.mode=a?.mode??c?.mode??Y(e,t+100,8),this.uid=a?.uid??c?.uid??Y(e,t+108,8),this.gid=a?.gid??c?.gid??Y(e,t+116,8),this.size=ji(a?.size??Xi(e,t+124)),this.mtime=a?.mtime??c?.mtime??ct(e,t+136,12),this.cksum=Ki(e,t+148),c&&this.#t(c,!0),a&&this.#t(a),pe(r)&&(this.#e=r||"0"),this.#e==="5"&&(this.size=0),this.#e==="0"&&this.path.slice(-1)==="/"&&(this.#e="5"),this.linkpath=M(e,t+157,100),N(e,t+257,t+263)==="ustar\0")if(this.uname=a?.uname??c?.uname??M(e,t+265,32),this.gname=a?.gname??c?.gname??M(e,t+297,32),this.devmaj=a?.devmaj??c?.devmaj??Y(e,t+329,8)??0,this.devmin=a?.devmin??c?.devmin??Y(e,t+337,8)??0,e[t+475]!==0){let d=M(e,t+345,155);d&&(this.path=d+"/"+this.path)}else{let d=M(e,t+345,130);d&&(this.path=d+"/"+this.path),this.atime=s?.atime??n?.atime??ct(e,t+476,12),this.ctime=s?.ctime??n?.ctime??ct(e,t+488,12)}let h=256,l=0;for(let d=t;d<t+148;d++)h+=e[d],l+=e[d]>>7;for(let d=t+156;d<t+512;d++)h+=e[d],l+=e[d]>>7;this.cksumValid=h===this.cksum||h-256*l===this.cksum,this.cksum===void 0&&h===256&&(this.nullBlock=!0)}#t(e,t=!1){Object.assign(this,Object.fromEntries(Object.entries(e).filter(([s,n])=>!(n==null||s==="size"&&(t||Number(n)<0)||s==="path"&&t||s==="linkpath"&&t||s==="global"))))}encode(e,t=0){if(e||(e=this.block=new Uint8Array(512)),this.#e==="Unsupported"&&(this.#e="0"),!(e.length>=t+512))throw new Error("need 512 bytes for header");let s=this.ctime||this.atime?130:155,n=Yi(this.path||"",s),r=n[0],o=n[1];this.needPax=!!n[2],this.needPax=j(e,t,100,r)||this.needPax,this.needPax=_(e,t+100,8,this.mode)||this.needPax,this.needPax=_(e,t+108,8,this.uid)||this.needPax,this.needPax=_(e,t+116,8,this.gid)||this.needPax,this.needPax=_(e,t+124,12,this.size)||this.needPax,this.needPax=ht(e,t+136,12,this.mtime)||this.needPax,e[t+156]=Number(this.#e.codePointAt(0)),this.needPax=j(e,t+157,100,this.linkpath)||this.needPax,ot("ustar\x0000",e,t+257),this.needPax=j(e,t+265,32,this.uname)||this.needPax,this.needPax=j(e,t+297,32,this.gname)||this.needPax,this.needPax=_(e,t+329,8,this.devmaj)||this.needPax,this.needPax=_(e,t+337,8,this.devmin)||this.needPax,this.needPax=j(e,t+345,s,o)||this.needPax,e[t+475]!==0?this.needPax=j(e,t+345,155,o)||this.needPax:(this.needPax=j(e,t+345,130,o)||this.needPax,this.needPax=ht(e,t+476,12,this.atime)||this.needPax,this.needPax=ht(e,t+488,12,this.ctime)||this.needPax);let a=256;for(let c=t;c<t+148;c++)a+=e[c];for(let c=t+156;c<t+512;c++)a+=e[c];return this.cksum=a,_(e,t+148,8,this.cksum),this.cksumValid=!0,this.needPax}get type(){return this.#e==="Unsupported"?this.#e:fe.get(this.#e)}get typeKey(){return this.#e}set type(e){let t=String(De.get(e));if(pe(t)||t==="Unsupported")this.#e=t;else if(pe(e))this.#e=e;else throw new TypeError("invalid entry type: "+e)}},Yi=(i,e)=>{if(U(i)<100)return[i,"",!1];let s=i.charAt(0)==="/"?"/":".",n=D(i),r=Ce(i),o=!0;do{if(n.length<=e&&U(n)<=e){if(!o){let a=n.length,c=i.length;for(;i.charCodeAt(a)===47;)a++;for(;c>a&&i.charCodeAt(c-1)===47;)c--;r=W(i.slice(a,c))}return U(r)<=100?[r,n,!1]:[r.slice(0,99),n,!0]}n=D(n),o=!1}while(n!==s);return[i.slice(0,99),"",!0]},M=(i,e,t)=>{let s=e,n=Math.min(e+t,i.length);for(;s<n&&i[s]!==0;)s++;return N(i,e,s)},ct=(i,e,t)=>qi(Y(i,e,t)),qi=i=>i===void 0?void 0:new Date(i*1e3),Y=(i,e,t)=>Number(i[e])&128?Vi(i.subarray(e,e+t)):Ji(i,e,t),Vi=i=>{try{return Tt(i)}catch{return}},Xi=(i,e)=>{if(Number(i[e])&128)return Y(i,e,12);let t=Math.min(e+12,i.length),s=e;for(;s<t&&i[s]===32;)s++;let n=0,r=0;for(;s<t&&(r=i[s]-48)>=0&&r<8;)n=n*8+r,s++;for(;s<t&&i[s]===32;)s++;for(;s<t;)if(i[s++]!==0)return;return n},Ki=(i,e)=>{let t=Math.min(e+8,i.length),s=e;for(;s<t&&Ot(i[s]);)s++;let n=s,r=0,o=0;for(;s<t&&(o=i[s]-48)>=0&&o<8;)r=r*8+o,s++;if(s!==n)return s===t||i[s]===0||Ot(i[s])?r:void 0},Ot=i=>i===32||i>=9&&i<=13,Zi=i=>isNaN(i)?void 0:i,Ji=(i,e,t)=>{let s=Number(i[e])-48;if(!(s>=0&&s<8))return Zi(parseInt(M(i,e,t).trim(),8));let n=Math.min(e+t,i.length),r=0,o=e;for(;o<n&&(s=i[o]-48)>=0&&s<8;)r=r*8+s,o++;return r},Qi={12:8589934591,8:2097151},_=(i,e,t,s)=>s===void 0?!1:s>Qi[t]||s<0?(At(s,i.subarray(e,e+t)),!0):(es(i,e,t,s),!1),es=(i,e,t,s)=>ot(ts(s,t),i,e),ts=(i,e)=>is(Math.floor(i).toString(8),e),is=(i,e)=>(i.length===e-1?i:"0".repeat(e-i.length-2)+i+" ")+"\0",ht=(i,e,t,s)=>s===void 0?!1:_(i,e,t,Math.floor(s.getTime()/1e3)),j=(i,e,t,s)=>s===void 0?!1:(Pe(s,i,e,t),s.length!==U(s)||s.length>t);var Ft=/^\d+$/,q=class i{atime;mtime;ctime;charset;comment;gid;uid;gname;uname;linkpath;dev;ino;nlink;path;size;mode;sparse;global;constructor(e,t=!1){this.atime=e.atime,this.charset=e.charset,this.comment=e.comment,this.ctime=e.ctime,this.dev=e.dev,this.gid=e.gid,this.global=t,this.gname=e.gname,this.ino=e.ino,this.linkpath=e.linkpath,this.mtime=e.mtime,this.nlink=e.nlink,this.path=e.path,this.size=e.size,this.sparse=e.sparse,this.uid=e.uid,this.uname=e.uname}encode(){let e=this.encodeBody();if(e==="")return new Uint8Array(0);let t=U(e),s=512*Math.ceil(1+t/512),n=new Uint8Array(s);return new R({path:("PaxHeader/"+Ce(this.path??"")).slice(0,99),mode:this.mode||420,uid:this.uid,gid:this.gid,size:t,mtime:this.mtime,type:this.global?"GlobalExtendedHeader":"ExtendedHeader",linkpath:"",uname:this.uname||"",gname:this.gname||"",devmaj:0,devmin:0,atime:this.atime,ctime:this.ctime}).encode(n),Pe(e,n,512,t),n}encodeBody(){return this.encodeField("path")+this.encodeField("ctime")+this.encodeField("atime")+this.encodeField("dev")+this.encodeField("ino")+this.encodeField("nlink")+this.encodeField("charset")+this.encodeField("comment")+this.encodeField("gid")+this.encodeField("gname")+this.encodeField("linkpath")+this.encodeField("mtime")+this.encodeField("size")+this.encodeField("uid")+this.encodeField("uname")}encodeField(e){if(this[e]===void 0)return"";let t=this[e],s=typeof t=="object"?t.getTime()/1e3:t,n=" "+(e==="dev"||e==="ino"||e==="nlink"?"SCHILY.":"")+e+"="+s+`
`,r=U(n),o=Math.floor(Math.log(r)/Math.log(10))+1;return r+o>=Math.pow(10,o)&&(o+=1),o+r+n}static parse(e,t,s=!1){return i.parseBytes(new TextEncoder().encode(e),t,s)}static parseBytes(e,t,s=!1){return new i(ss(ns(e),t),s)}},ss=(i,e)=>e?Object.assign({},e,i):i,ns=i=>{let e=Object.create(null),t=0;for(;t<i.length&&i[t]!==0;){let s=t;for(;s<i.length&&i[s]>=48&&i[s]<=57;)s++;let n=t+Number(N(i,t,s));if(s===t||i[s]!==32||i[s+1]===32||i[s+1]===9||n<=s+1||n>i.length||i[n-1]!==10)throw new Error("invalid PAX record");rs(e,N(i,s+1,n-1)),t=n}return e},rs=(i,e)=>{let t=e.split("=");if(t.length===1)throw new Error("invalid PAX record");let s=t.shift();if(!s)return i;let n=s.replace(/^SCHILY\.(dev|ino|nlink)/,"$1");n.startsWith("GNU.sparse.")&&(i.sparse=!0);let r=t.join("="),o=r.indexOf("\0"),a=o===-1?r:r.slice(0,o);switch(n){case"path":case"linkpath":case"type":case"charset":case"comment":case"gname":case"uname":i[n]=a;break;case"ctime":case"atime":case"mtime":let c=new Date(Number(a)*1e3);isNaN(c.getTime())||(i[n]=c);break;case"size":if(!Ft.test(r)||!Number.isSafeInteger(+r))throw new Error("invalid PAX size");i[n]=+r;break;case"gid":case"uid":case"dev":case"ino":case"nlink":case"mode":if(!Ft.test(a.trim()))break;let h=+a;if(!Number.isSafeInteger(h))break;i[n]=h;break}return i};var A={name:"gzip",headLength:2,detect:i=>i[0]===31&&i[1]===139,decompress:()=>new DecompressionStream("gzip"),compress:i=>{let e=new CompressionStream("gzip");if(!i?.portable)return e;let t=0;return{writable:e.writable,readable:e.readable.pipeThrough(new TransformStream({transform:(s,n)=>{t<=9&&t+s.length>9&&(s[9-t]=255),t+=s.length,n.enqueue(s)}}))}}};var Pt=(/* unused pure expression or super */ null && ({C:"cwd",f:"file",z:"gzip",P:"preservePaths",U:"unlink","strip-components":"strip",stripComponents:"strip","keep-newer":"newer",keepNewer:"newer","keep-newer-files":"newer",keepNewerFiles:"newer",k:"keep","keep-existing":"keep",keepExisting:"keep",m:"noMtime","no-mtime":"noMtime",p:"preserveOwner",L:"follow",h:"follow",onentry:"onEntry",onReadEntry:"onEntry"})),y=i=>{let e=Object.assign(Object.create(null),i);for(let[t,s]of Object.entries(Pt))e[t]!==void 0&&(e[s]??=e[t]),delete e[t];return e.noChmod===!1&&(e.chmod??=!0),delete e.noChmod,e};var z=i=>{if(i.length===1)return new Uint8Array(i[0]);let e=0;for(let n of i)e+=n.length;let t=new Uint8Array(e),s=0;for(let n of i)t.set(n,s),s+=n.length;return t};var k=(i,e)=>Object.assign(Object.create(null),i,e),V=(i,e,t)=>{if(e==null||e===0)return t;if(e===1/0||Number.isInteger(e)&&Number(e)>0)return e;throw new TypeError(`${i} must be a positive integer`)};var os=new Set(["File","OldFile","ContiguousFile"]),as=new Set(["File","OldFile","Link","SymbolicLink","CharacterDevice","BlockDevice","Directory","FIFO","ContiguousFile","GNUDumpDir","SparseFile"]),Le=i=>i.replaceAll("\\","/"),X=class{header;extended;globalExtended;type;path;mode;uid;gid;uname;gname;size;mtime;atime;ctime;linkpath;devmaj;devmin;dev;ino;nlink;absolute;ignore;invalid=!1;unsupported=!1;constructor(e,t,s,n=!1){if(!e.path)throw new Error("no path provided for tar.ReadEntry");this.header=e,this.extended=t,this.globalExtended=s,this.type=e.sparse&&os.has(e.type)?"SparseFile":e.type,this.ignore=!as.has(this.type),this.path=n?Le(e.path):e.path,this.mode=e.mode&&e.mode&4095,this.uid=e.uid,this.gid=e.gid,this.uname=e.uname,this.gname=e.gname,this.size=e.size??0,this.mtime=e.mtime,this.atime=e.atime,this.ctime=e.ctime;let r=this.type==="Link"||this.type==="SymbolicLink";this.linkpath=r&&e.linkpath?n?Le(e.linkpath):e.linkpath:void 0,this.devmaj=e.devmaj,this.devmin=e.devmin,s&&this.#e(s),t&&(this.#e(t),t.path!=null&&(this.path=n?Le(t.path):t.path),r&&t.linkpath!=null&&(this.linkpath=n?Le(t.linkpath):t.linkpath))}#e(e){e.uid!=null&&(this.uid=e.uid),e.gid!=null&&(this.gid=e.gid),e.uname!=null&&(this.uname=e.uname),e.gname!=null&&(this.gname=e.gname),e.mtime!=null&&(this.mtime=e.mtime),e.atime!=null&&(this.atime=e.atime),e.ctime!=null&&(this.ctime=e.ctime),e.dev!=null&&(this.dev=e.dev),e.ino!=null&&(this.ino=e.ino),e.nlink!=null&&(this.nlink=e.nlink)}},Ut=new TextDecoder,Ct=i=>{let e="";for(let t of i)e+=Ut.decode(t,{stream:!0});return e+Ut.decode()},Dt=()=>new TypeError("Body has already been consumed"),ue=class extends X{#e;#t=!1;#i;constructor(e,t,s,n,r){super(e,t,s,n),this.#e=r}get bodyUsed(){return this.#t}get body(){if(this.#i)return this.#i;let e=!1;return this.#i=new ReadableStream({pull:async t=>{e||(this.#s(),e=!0);let[s]=await this.#n(1);s?t.enqueue(s):t.close()}},{highWaterMark:0})}#s(){if(this.#t)throw Dt();this.#t=!0}#r(e,t=1/0){let s=this.#e;for(;s&&e.length<t;){let n=s.readBody(this);if(n===null)break;if(n===void 0)return!1;e.push(n)}return!0}async#n(e){let t=[];for(;!this.#r(t,e);)await this.#e?.fill();return t}async bytes(){this.#s();let e=[];for(;!this.#r(e);)await this.#e?.fill();return z(e)}async arrayBuffer(){return(await this.bytes()).buffer}async text(){return this.#s(),Ct(await this.#n())}async blob(){return this.#s(),new Blob(await this.#n())}},me=class extends X{#e;#t=!1;#i;constructor(e,t,s,n,r){super(e,t,s,n),this.#e=r}get bodyUsed(){return this.#t}get body(){return this.#i??=this.#s()}*#s(){this.#r();for(let e;e=this.#e?.readBody(this);)yield e}#r(){if(this.#t)throw Dt();this.#t=!0}#n(){this.#r();let e=[];for(let t;t=this.#e?.readBody(this);)e.push(t);return e}bytes(){return z(this.#n())}arrayBuffer(){return this.bytes().buffer}text(){return Ct(this.#n())}};var Lt=(i,e,t,s)=>(i.file&&(s.file=i.file),s.code=typeof t=="object"&&t.code||e,s.tarCode=e,s),we=(i,e,t,s={})=>Object.assign(typeof t=="object"?t:new Error(`${e}: ${t}`),Lt(i,e,t,s)),x=(i,e,t,s={})=>{let n=Object.hasOwn(s,"recoverable")&&s.recoverable===!1;if(i.strict||n)throw we(i,e,t,s);Lt(i,e,t,s),typeof t=="object"&&(s=Object.assign(t,s),t=t.message),i.onwarn?.(e,t,s)};var Mt=0,K=1,Me=2,_e=3,_t=4,lt={type:"entryEnd"},cs={type:"end"},hs=new Set(["ExtendedHeader","OldExtendedHeader","GlobalExtendedHeader","NextFileHasLongPath","NextFileHasLongLinkpath"]),ls=new Set(["Link","SymbolicLink","CharacterDevice","BlockDevice","FIFO","TapeVolumeHeader"]),It=(i,e,t)=>{for(let s=0;s<t;s++)if(!i[e+s*24]||!i[e+s*24+12])return!1;return!0},Bt=i=>{let e=i.indexOf(0);return N(i,0,e===-1?i.length:e)},I=class{maxMetaEntrySize;position=0;offset=0;#e;#t;#i;#s=[];#r;#n=0;#a;#o=0;#c=Mt;#l;#d;#y;#x=0;#f=0;#p=0;#u;#w;#k;#R;#S;#b=!1;#g;#v=!1;#m=!1;#E=0;constructor(e={},t){e=this.#e=k(e),this.maxMetaEntrySize=e.maxMetaEntrySize||1024*1024,this.#t=e.filter;let s=e.platform==="win32";this.#i=t??((n,r,o)=>new X(n,r,o,s))}warn(e,t,s){x(this.#e,e,t,s)}push(e){this.#b||this.#s.push(e)}end(){this.#b=!0}get bodyRemain(){let e=this.#r,t=this.#c;return t!==Me&&t!==_e||this.#s.length||e&&this.#n<e.length?0:this.#p}skipBody(){this.#m=this.#c===Me,this.offset+=this.#p,this.#f=this.#p=0,this.#A()}next(){if(this.#m)return this.#m=!1,lt;for(;;){let e=this.#r,t=this.#n;if(!e||t===e.length){if(e=this.#r=this.#s.shift(),t=this.#n=0,!e){if(!this.#b||this.#E===2)return;let l=this.#O();if(l)return l}continue}let s=e.length-t,n=this.#c;if(n<=K){let l;if(this.#o===0&&s>=512)this.#n=t+512,l=this.#N(e,t);else{let d=this.#a??=new Uint8Array(512),p=Math.min(512-this.#o,s);if(d.set(e.subarray(t,t+p),this.#o),this.#n=t+p,this.#o+=p,this.#o<512)continue;this.#o=0,l=this.#N(d,0)}if(l)return l;continue}let r=this.#p,o=s<r?s:r,a=this.#f,c=o<a?o:a;this.#n=t+o,this.offset+=o,this.#p=r-o,this.#f=a-c;let h=o===r;if(n===_t){let l=this.#y;l.set(e.subarray(t,t+c),this.#x),this.#x+=c,h&&(this.#A(),this.#F(l));continue}if(h&&this.#A(),n!==_e){if(c===0){if(h)return lt;continue}return this.#m=h,{type:"body",data:c===e.length?e:e.subarray(t,t+c)}}}}#A(){let e=this.#l;e&&(this.position=this.offset,this.#l=void 0),!e?.invalid&&!this.#v&&(this.#g=!0),this.#v=!1,this.#c=K}#O(){let e=this.#c;if(e>K){let t=this.#l,s=(512-this.#p%512)%512,n=this.#p+s;this.#l=void 0,this.#y=void 0,this.#c=K,!t?.invalid&&!this.#v&&(this.#g=!0),this.#v=!1,this.#m=e===Me,this.warn("TAR_BAD_ARCHIVE",`Truncated input (needed ${n} more bytes, only ${s} available)`,{entry:t,header:this.#d});return}if(this.#m)return this.#m=!1,lt;if(this.#S){this.#S=void 0,this.warn("TAR_BAD_ARCHIVE","Truncated input (in the extension blocks of a GNU sparse header)",{header:this.#d});return}return this.#E===0&&(this.#E=1,(e===Mt||this.#g===!1)&&this.warn("TAR_BAD_ARCHIVE","Unrecognized archive format")),this.#E=2,cs}#N(e,t){this.offset+=512,this.#g===void 0&&(this.#g=!1);let s=this.#S;if(s){let f=this.#d;if(!e[t+504])return this.#S=void 0,this.#z(f,s.ex);It(e,t,21)||this.#h("GNU sparse extension block with an unused extent",f);return}let n=this.#u,r=this.#w,o=this.#k;(r!==void 0||o!==void 0)&&(n=Object.assign(Object.create(null),n),n.path??=r,n.linkpath??=o);let a=new R(e,t,n,this.#R);if(a.nullBlock){this.#b=!0,this.#r=void 0,this.#s.length=0,this.#o=0,this.#c=K;return}let c=a.type,h=hs.has(c);if(!a.cksumValid){this.#T(a,"checksum failure",!1);return}let l=N(e,t+257,t+265);e[t+345]&&l.startsWith("ustar")&&l[5]!=="\0"&&l!=="ustar  \0"&&this.#h("prefix with an unknown ustar magic",a);let d=a.size;d===void 0&&this.#h("invalid size",a),(d&&ls.has(c)||c==="Directory"&&n?.size)&&this.#h(`${c} entry with a body`,a),d&&!h&&c!=="GNUDumpDir"&&a.path?.endsWith("/")&&this.#h("entry with a body and a directory name",a);let p=!1;if(e[t+482]){let f=l==="ustar  \0";c==="SparseFile"?((!f||!It(e,t+386,4))&&this.#h("GNU sparse extension without the GNU magic and 4 extents",a),p=!0):f&&e[t+386]&&this.#h(`GNU sparse extension in a ${c} header`,a)}if(!a.path&&!h){p&&this.#h("path is required",a),this.#T(a,"path is required",!0);return}if((c==="Link"||c==="SymbolicLink")&&!(n?.linkpath??a.linkpath)){this.#T(a,"linkpath required",!0);return}if(this.#d=a,this.#f=d,this.#p=512*Math.ceil(d/512),d||(this.#g=!0),h){d>this.maxMetaEntrySize&&this.#h(`${c} entry larger than maxMetaEntrySize`,a),(c==="NextFileHasLongPath"?r!==void 0:c==="NextFileHasLongLinkpath"?o!==void 0:c!=="GlobalExtendedHeader"&&this.#u)&&this.#h(`two ${c} entries for one entry`,a),this.#u&&c.startsWith("NextFile")&&this.#h(`${c} entry after a PAX header`,a),d>0&&(this.#y=new Uint8Array(d),this.#x=0,this.#c=_t);return}if(p){this.#S={ex:n};return}return this.#z(a,n)}#z(e,t){let s=e.size;this.#u=this.#w=this.#k=void 0;let n=this.#i(e,t,this.#R);return!n.ignore&&this.#t&&!this.#t(n.path,n)&&(n.ignore=!0),s?(this.#l=n,this.#c=n.ignore?_e:Me):(this.#c=K,this.position=this.offset,this.#m=!n.ignore),{type:"entry",entry:n}}#T(e,t,s){this.#u=this.#w=this.#k=void 0;let n=s?e.size:0;n&&(this.#d=e,this.#f=n,this.#p=512*Math.ceil(n/512),this.#c=_e,this.#v=!0),this.warn("TAR_ENTRY_INVALID",t,{header:e})}#h(e,t){throw this.#b=!0,this.#r=this.#y=void 0,this.#s.length=0,this.#o=0,this.#c=K,this.#E=2,we(this.#e,"TAR_BAD_ARCHIVE",e,{header:t,recoverable:!1})}#F(e){let t=this.#d,s=t.type;if(s==="NextFileHasLongPath"){this.#w=Bt(e);return}if(s==="NextFileHasLongLinkpath"){this.#k=Bt(e);return}let n=s==="GlobalExtendedHeader",r;try{r=q.parseBytes(e,n?this.#R:void 0,n)}catch(o){this.#h(o.message,t)}if(!n){(r.path!==void 0&&this.#w!==void 0||r.linkpath!==void 0&&this.#k!==void 0)&&this.#h("PAX name after a GNU long name",t),this.#u=r;return}(r.size!==void 0||r.path!==void 0||r.linkpath!==void 0)&&this.#h("size or path in a global PAX header",t),this.#R=r}};var ds=(/* unused pure expression or super */ null && (16*1024*1024)),Ht=(/* unused pure expression or super */ null && (64*1024)),ps=(/* unused pure expression or super */ null && (1024*1024)),Be=Symbol.for("tar.readFile.skip"),Ie=class{pos=0;size=0;#e;#t=Ht;constructor(e){this.#e=V("maxReadSize",e,ds)}next(){let e=Math.min(this.#t,this.#e,this.size-this.pos);return this.#t*=2,e}skip(e){return e<ps||this.pos+e>this.size?!1:(this.pos+=e,this.#t=Ht,!0)}};async function*index_min_fs(i,e,t){let s=await i.open(e,"r");try{t.size=(await s.stat()).size;for(let n;n=t.next();){let r=new Uint8Array(n),{bytesRead:o}=await s.read(r,0,n,t.pos);if(!o)break;t.pos+=o,yield o<n?r.subarray(0,o):r}}finally{await s.close().catch(()=>{})}}function*us(i,e,t){let s=i.openSync(e,"r");try{t.size=i.fstatSync(s).size;for(let n;n=t.next();){let r=new Uint8Array(n),o=i.readSync(s,r,0,n,t.pos);if(!o)break;t.pos+=o,yield o<n?r.subarray(0,o):r}}finally{try{i.closeSync(s)}catch{}}}var B=(i,e,t)=>{let s=new Ie(t);return Object.assign(index_min_fs(i,e,s),{[Be]:n=>s.skip(n)})},H=(i,e,t)=>{let s=new Ie(t);return Object.assign(us(i,e,s),{[Be]:n=>s.skip(n)})};var dt=()=>{},ge=i=>Math.max(512,...i.map(e=>e.headLength)),ms=i=>{try{let e=new R(i);return e.cksumValid||e.nullBlock}catch{return!1}},xe=(i,e,t="")=>i.find(s=>s.detect(e))??(ms(e)?void 0:i.find(s=>s.extensions?.some(n=>t.endsWith(n)))),$t=i=>typeof i.maxDecompressionRatio=="number"?i.maxDecompressionRatio:1e3,He=(i,e)=>we(i,"TAR_ABORT",e,{recoverable:!1}),Gt=(i,e,t)=>He(i,new Error(`max decompression ratio exceeded: ${e.toFixed(2)} > ${t}`)),ws=()=>new TypeError("The body of an entry cannot be read after a later entry"),ye=class{parser;current;ended=!1;constructor(e){this.parser=e}entry(){if(this.current=void 0,this.ended)return null;for(let e;e=this.parser.next();){if(e.type==="end")return this.ended=!0,null;if(e.type==="entry"&&!e.entry.ignore)return this.current=e.entry}}body(e){if(e!==this.current)throw ws();let t=this.parser.next();if(t)return t.type==="body"?t.data:(this.current=void 0,null)}},Wt=(i,e)=>{if(i.current)return;let t=i.parser.bodyRemain;t&&e[Be]?.(t)&&i.parser.skipBody()},ys=i=>{if(E(i))return[i].values();if(rt(i))return[new Uint8Array(i)].values();if(P(i)&&(i=i.stream()),Fe(i)){let e=i.getReader();return{next:()=>e.read(),return:()=>e.cancel()}}return Symbol.asyncIterator in i?i[Symbol.asyncIterator]():i[Symbol.iterator]()},S=class{parser;#e;#t;#i;#s;#r;#n;#a=!1;constructor(e,t={}){t=k(t);let s=t.platform==="win32";this.parser=new I(t,(n,r,o)=>new ue(n,r,o,s,this)),this.#e=new ye(this.parser),this.#t=t,this.#i=ys(e)}poll(){return this.#a?null:this.#e.entry()}readBody(e){return this.#e.body(e)}fill(){return this.#n??=this.#o()}async#o(){try{let e=this.#s??=await this.#c(this.#i),t=this.#r;this.#r=void 0,e===this.#i&&Wt(this.#e,e);let s=t?{value:t,done:!1}:await e.next();s.done?this.parser.end():this.parser.push(s.value)}finally{this.#n=void 0}}async#c(e){let t=this.#t,s=[...t.codecs??[],A],n=ge(s),r;for(;!r||r.length<n;){let m=await e.next();if(m.done)break;r=r?z([r,m.value]):m.value}let o=r&&xe(s,r,t.file);if(!o)return this.#r=r,e;let a=0,c=0,{readable:h,writable:l}=o.decompress(),d=l.getWriter(),p=h.getReader(),f=!1;(async()=>{try{for(;;){if(await d.ready,f)return;let m=r?{value:r,done:!1}:await e.next();if(r=void 0,f)return;if(m.done)return await d.close();a+=m.value.length,await d.write(m.value)}}catch(m){f||await d.abort(m).catch(dt)}})();let u=$t(t);return{next:async()=>{let m=await p.read().catch(v=>{throw He(t,v)});if(!m.done){c+=m.value.length;let v=c/a;if(v>u)throw Gt(t,v,u)}return m},return:async()=>(f=!0,await p.cancel().catch(dt),await d.abort().catch(dt),await e.return?.(),{value:void 0,done:!0})}}async next(){try{for(;;){let e=this.poll();if(e)return{value:e,done:!1};if(e===null)break;await this.fill()}}catch(e){throw await this.return(),e}return this.return()}async return(){return this.#a||(this.#a=!0,this.#e.current=void 0,await(this.#s??this.#i).return?.()),{value:void 0,done:!0}}[Symbol.asyncIterator](){return this}},b=class{parser;#e;#t;#i;#s;#r;#n=!1;constructor(e,t={}){t=k(t);let s=t.platform==="win32";this.parser=new I(t,(n,r,o)=>new me(n,r,o,s,this)),this.#e=new ye(this.parser),this.#t=t,this.#i=E(e)?[e].values():rt(e)?[new Uint8Array(e)].values():e[Symbol.iterator]()}readBody(e){for(;;){let t=this.#e.body(e);if(t!==void 0)return t;this.#a()}}#a(){let e=this.#s??=this.#o(this.#i),t=this.#r;this.#r=void 0,e===this.#i&&Wt(this.#e,e);let s=t?{value:t,done:!1}:e.next();s.done?this.parser.end():this.parser.push(s.value)}#o(e){let t=this.#t,s=[...t.codecs??[],A],n=ge(s),r,o;for(;(!r||r.length<n)&&!(o=e.next()).done;)r=r?z([r,o.value]):o.value;let a=r&&xe(s,r,t.file);if(!r||!a)return this.#r=r,e;let{decompressSync:c}=a;if(!c)throw He(t,new Error(`the ${a.name} codec has no decompressSync function`));let h=[r];for(;!(o=e.next()).done;)h.push(o.value);let l=z(h),d=$t(t),p;try{p=c(l,{maxOutputLength:l.length*d})}catch(w){throw He(t,w)}let f=p.length/l.length;if(f>d)throw Gt(t,f,d);return[p].values()}next(){try{for(;;){let e=this.#n?null:this.#e.entry();if(e)return{value:e,done:!1};if(e===null)break;this.#a()}}catch(e){throw this.return(),e}return this.return()}return(){return this.#n||(this.#n=!0,this.#e.current=void 0,(this.#s??this.#i).return?.()),{value:void 0,done:!0}}[Symbol.iterator](){return this}},pt=(i,e)=>new S(i,e),jt=(i,e)=>new b(i,e);var Yt=(i,e,t)=>(i&=4095,t&&(i=(i|384)&-19),e&&(i&256&&(i|=64),i&32&&(i|=8),i&4&&(i|=1)),i);var $e=["|","<",">","?",":"],ft=$e.map(i=>String.fromCodePoint(61440+Number(i.codePointAt(0)))),gs=new Map($e.map((i,e)=>[i,ft[e]])),xs=new Map(ft.map((i,e)=>[i,$e[e]])),ut=i=>$e.reduce((e,t)=>e.split(t).join(gs.get(t)),i),qt=i=>ft.reduce((e,t)=>e.split(t).join(xs.get(t)),i);var Z=i=>i===47||i===92,ks=i=>i>=65&&i<=90||i>=97&&i<=122,$=i=>{let e=i.length,t=0;if(Z(i.charCodeAt(0))){if(t=1,Z(i.charCodeAt(1))){let s=2,n=s;for(;s<e&&!Z(i.charCodeAt(s));)s++;if(s<e&&s!==n){for(n=s;s<e&&Z(i.charCodeAt(s));)s++;if(s<e&&s!==n){for(n=s;s<e&&!Z(i.charCodeAt(s));)s++;s===e?t=s:s!==n&&(t=s+1)}}}}else ks(i.charCodeAt(0))&&i.charCodeAt(1)===58&&(t=Z(i.charCodeAt(2))?3:2);return i.slice(0,t)},ke=i=>Z(i.charCodeAt(0))||$(i).length===3,Ge=(i,e)=>{let t=ke(e)?e:i+"/"+e,s=$(t);return s+C("/",t.slice(s.length)).slice(1)},Xt=i=>{let e=$(i),t=D(i.slice(e.length));return t==="."?e:e+t};var We=i=>{let e="";for(let t;t=$(i);)i.charAt(0)==="/"&&i.slice(0,4)!=="//?/"&&(t="/"),i=i.slice(t.length),e+=t;return[e,i]};var je=i=>new ReadableStream({pull:async e=>{let t=await i.next();t.done?e.close():e.enqueue(t.value)},cancel:async()=>{await i.return?.()}},{highWaterMark:0});var se=i=>{let e=i.length-1,t=-1;for(;e>-1&&i.charAt(e)==="/";)t=e,e--;return t===-1?i:i.slice(0,t)};var Ss=new TextEncoder,Kt=(i,e)=>e?se(e)+"/"+i.replace(/^\.(\/|$)/,""):i,ne=class{path;type;mode;uid;gid;uname;gname;size;mtime;atime;ctime;linkpath;dev;ino;nlink;body;absolute;header;constructor(e,t){if(e.type==="Unsupported")throw new Error("writing entry that should be ignored");if(typeof t=="string"&&(t=Ss.encode(t)),this.path=e.path,this.type=e.type??"File",this.mode=e.mode,this.uid=e.uid,this.gid=e.gid,this.uname=e.uname,this.gname=e.gname,e.size===void 0&&t!==void 0&&!E(t)&&!P(t))throw new TypeError("a stream body needs the size option");this.size=e.size??(E(t)?t.length:P(t)?t.size:0),this.mtime=e.mtime,this.atime=e.atime,this.ctime=e.ctime,this.linkpath=e.linkpath,this.dev=e.dev,this.ino=e.ino,this.nlink=e.nlink,this.body=t}encode(e={},t=new Uint8Array(512)){e=k(e);let s=Kt(this.path,e.prefix),n=this.type==="Link"&&this.linkpath!==void 0?Kt(this.linkpath,e.prefix):this.linkpath,{uid:r,gid:o,uname:a,gname:c,size:h,mtime:l,atime:d,ctime:p}=this;if(this.header=new R({path:s,linkpath:n,mode:this.mode,uid:r,gid:o,size:h,mtime:l,type:this.type,uname:a,gname:c,atime:d,ctime:p}),!this.header.encode(t)||e.noPax)return[t];let{dev:f,ino:w,nlink:u}=this;return[new q({atime:d,ctime:p,gid:o,gname:c,mtime:l,path:s,linkpath:n,size:h,uid:r,uname:a,dev:f,ino:w,nlink:u}).encode(),t]}};var bs=16*1024*1024,T=()=>{},Se=i=>512*Math.ceil(i/512),J=i=>i.replaceAll("\\","/"),mt=i=>`${i.dev}:${i.ino}`,O={bigint:!0},wt=({dev:i,ino:e})=>typeof e=="number"&&!(Number.isSafeInteger(i)&&Number.isSafeInteger(e)),Zt=(i,e)=>typeof i==typeof e?i===e:Number(i)===Number(e),Ye=(i,e)=>Zt(i.dev,e.dev)&&Zt(i.ino,e.ino),vs=i=>typeof i.size=="number"?i:{isFile:()=>i.isFile(),isDirectory:()=>i.isDirectory(),isSymbolicLink:()=>i.isSymbolicLink(),dev:Number(i.dev),ino:Number(i.ino),nlink:Number(i.nlink),mode:Number(i.mode),uid:Number(i.uid),gid:Number(i.gid),size:Number(i.size),mtime:i.mtime,atime:i.atime,ctime:i.ctime},ii=(i,e)=>typeof i.ino=="bigint"&&typeof e.ino=="bigint"&&!(i.dev===e.dev&&i.ino===e.ino),yt=(i,e)=>Object.assign(new Error(i),{path:e,syscall:"read",code:"EOF"}),si=(i,e)=>yt(`encountered unexpected EOF: ${i} has fewer than the ${e} bytes of its stat`,i),ni=(i,e)=>yt(`did not encounter expected EOF: ${i} has more than the ${e} bytes of its stat`,i),ri=i=>i.absolute??i.path,Es=i=>Object.assign(new Error("writing more data than expected"),{path:ri(i)}),oi=i=>Symbol.asyncIterator in i||Symbol.iterator in i,Rs=i=>typeof i.encode=="function",F=class{path;absolute;up;linkpath;ready;constructor(e,t){this.path=e,this.absolute=t}},be=class{opt;fs;cwd;win32;big;maxReadSize;header;codec;codecOptions;ended=!1;head;tail;wake;#e=new Map;constructor(e,t){e=this.opt=k(e),this.fs=e.fs,this.win32=e.platform==="win32",(e.bigint??this.win32)&&(this.big=O),this.maxReadSize=V("maxReadSize",e.maxReadSize,bs);let{prefix:s,noPax:n}=e;this.header={prefix:s&&this.win32?J(s):s,noPax:n};let r=e.cwd&&(this.win32?J(e.cwd):e.cwd);if(r&&!(this.win32?ke:de)(r))throw new TypeError("cwd must be an absolute path");this.cwd=r&&this.#t(r,"");let o=e,a=["gzip","brotli","zstd","compress"].filter(h=>o[h]);if(a.length>1)throw new TypeError(`${a.join(", ")} are mutually exclusive`);let[c]=a;if(c){let h=e.compress,[l,d]=h?Array.isArray(h)?h:[h]:[[...e.codecs??[],A].find(p=>p.name===c),o[c]];if(!l?.[t])throw new TypeError(`no codec named ${l?.name??c} has a ${t} function`);this.codec=l,this.codecOptions={...typeof d=="object"?d:void 0,...l.name==="gzip"&&e.portable?{portable:!0}:void 0}}}#t(e,t){return this.win32?Ge(e,t):C(e,t)}resolve(e){if(!this.cwd||!this.fs)throw new TypeError("a path needs the cwd and fs options");return this.#t(this.cwd,this.win32?J(e):e)}add(e){if(this.ended)throw new Error("write after end");if(typeof e!="string")this.push(e);else{let t=this.win32?J(e):e;this.push(new F(t||"./",this.resolve(t)))}return this}end(){return this.ended=!0,this.wake?.(),this}push(e){let t={item:e};this.tail?this.tail.next=t:this.head=t,this.tail=t,this.wake?.()}shift(){this.head=this.head?.next,this.head||(this.tail=void 0)}needsExact(e){return wt(e)&&(e.isDirectory()?!!this.opt.follow:e.isFile()&&e.nlink>1)}plan(e,t,s){let{filter:n}=this.opt;if(!(n&&!n(e.path,vs(t)))){if(t.isDirectory()){for(let r=e.up;r;r=r.up)if(r.key===mt(s)){x(this.opt,"TAR_ENTRY_ERROR","directory is its own ancestor",{path:e.path,absolute:e.absolute});return}return"Directory"}if(t.isSymbolicLink())return"SymbolicLink";if(!t.isFile()){x(this.opt,"TAR_ENTRY_UNSUPPORTED","unsupported file type",{path:e.path,absolute:e.absolute});return}if(t.nlink>1){let r=mt(s),o=this.#e.get(r),a=this.cwd;if(o!==e.absolute&&o?.startsWith(a.endsWith("/")?a:a+"/"))return e.linkpath=L(a,o),"Link";this.#e.set(r,e.absolute)}return"File"}}children(e,t,s){let n=e.path==="./"?"":e.path.replace(/\/*$/,"/"),r=e.absolute.endsWith("/")?e.absolute:e.absolute+"/",o=this.opt.follow?{key:mt(s),up:e.up}:void 0;return[...t].sort().map(a=>{let c=new F(n+a,r+a);return c.up=o,c})}missing(e,t){if(t?.code!=="ENOENT")throw t;x(this.opt,"TAR_ENTRY_ERROR",t,{path:e.path,absolute:e.absolute})}changed(e,t){x(this.opt,"TAR_ENTRY_ERROR",t==="Directory"?"directory changed between lstat and readdir":"file changed between lstat and open",{path:e.path,absolute:e.absolute})}pathEntry(e,t,s,n,r){let{processUid:o,processUname:a=""}=this.opt,c=Number(t.uid),h=new ne({path:e.path,type:s,mode:Number(t.mode),uid:c,gid:Number(t.gid),uname:c===o?a:"",size:s==="File"?Number(t.size):0,mtime:t.mtime,atime:t.atime,ctime:t.ctime,linkpath:n&&this.win32?J(n):n,dev:Number(t.dev),ino:Number(t.ino),nlink:Number(t.nlink)},r);return h.absolute=e.absolute,this.#i(h,!0)}addedEntry(e){if(Rs(e))return this.#i(e,!1);let{filter:t}=this.opt;if(!(t&&!t(e.path,e))){if(e.type==="SparseFile"){x(this.opt,"TAR_ENTRY_UNSUPPORTED","unsupported entry type",{entry:e});return}return this.#i(new ne(e,e.body),!1)}}#i(e,t){let{opt:s,win32:n}=this,r=e.type==="Directory";n&&!t&&(e.path=J(e.path),e.linkpath&&(e.linkpath=J(e.linkpath)));let[o,a]=s.preservePaths?["",e.path]:We(e.path);return e.path=a,t&&(n&&(e.path=qt(e.path)),e.path===""&&(e.path="./")),o&&x(s,"TAR_ENTRY_INFO",`stripping ${o} from absolute path`,{entry:e,path:o+e.path}),t&&r&&!e.path.endsWith("/")&&(e.path+="/"),s.portable&&(e.uid=e.gid=e.dev=e.ino=e.nlink=void 0,e.uname=e.gname=void 0,e.atime=e.ctime=void 0),e.mode!==void 0&&(e.mode=Yt(e.mode,r,!!s.portable)),e.mtime=s.noMtime||s.portable&&r?void 0:s.mtime||e.mtime,e}},Jt=async(i,e,t,s,n,r)=>{for(;t<e.length&&s<n;){let{bytesRead:o}=await i.read(e,t,e.length-t,s);if(o<=0)throw si(r,n);if(o>n-s)throw ni(r,n);t+=o,s+=o}return s},Qt=(i,e,t,s,n,r,o)=>{for(;s<t.length&&n<r;){let a=i.readSync(e,t,s,t.length-s,n);if(a<=0)throw si(o,r);if(a>r-n)throw ni(o,r);s+=a,n+=a}return n};async function*As(i){if(E(i))yield i;else if(P(i)||Fe(i)){let e=(P(i)?i.stream():i).getReader();try{for(;;){let t=await e.read();if(t.done)break;yield t.value}}finally{await e.cancel().catch(T)}}else i&&(yield*i)}function*Ts(i){if(E(i))yield i;else if(i&&Symbol.iterator in i)yield*i;else if(i)throw new TypeError("PackSync needs a body that is a string, a Uint8Array, or an iterable")}var ai=(i,e,t)=>{if(t.length>e)throw Es(i);return e-t.length},ci=(i,e)=>{if(e)throw yt("encountered unexpected EOF",ri(i));return new Uint8Array(Se(i.size)-i.size)};async function*ei(i){if(!i.size)return;let e=i.size;for await(let s of As(i.body))e=ai(i,e,s),yield s;let t=ci(i,e);t.length&&(yield t)}function*ti(i){if(!i.size)return;let e=i.size;for(let s of Ts(i.body))e=ai(i,e,s),yield s;let t=ci(i,e);t.length&&(yield t)}var ve=class extends be{jobs;#e;#t=Promise.resolve();constructor(e={}){super(e,"compress"),this.jobs=V("jobs",this.opt.jobs,4)}async next(){let e=await(this.#e??=this.#i()).next();return e.done?{value:void 0,done:!0}:e}async return(){return this.end(),await this.#e?.return(),{value:void 0,done:!0}}[Symbol.asyncIterator](){return this}#i(){let{codec:e}=this;return e?.compress?this.#s(e.compress(this.codecOptions)):this.#r()}async*#s(e){let t=this.#r(),s,n=je({next:()=>t.next().catch(r=>{throw s={er:r},n.cancel().catch(T),r})}).pipeThrough(e).getReader();try{for(;;){let r=await n.read();if(s)throw s.er;if(r.done)break;yield r.value}}finally{await n.cancel().catch(T),await t.return()}}async*#r(){try{for(;;){let e=this.head;if(!e){if(this.ended)break;await new Promise(s=>this.wake=s);continue}this.#n();let{item:t}=e;if(t instanceof F)yield*this.#c(t);else if(!oi(t))yield*this.#d(t);else for await(let s of t)yield*this.#d(s);this.shift()}yield new Uint8Array(1024)}finally{for(let e=this.head;e;e=e.next){let{item:t}=e;if(!(t instanceof F)||!t.ready)break;await(await t.ready.catch(T))?.handle?.close().catch(T)}}}#n(){let e=this.fs,t=this.head;for(let s=0;t&&s<this.jobs;s++,t=t.next){let n=t.item;if(!(n instanceof F))break;if(n.ready)continue;let r=this.#a(e,n.absolute);r.catch(T);let o=this.#t.then(()=>r).then(([a,c])=>{let h=this.plan(n,a,c);return h&&{load:this.#o(e,n,a,c,h)}},a=>this.missing(n,a));this.#t=o.catch(T),n.ready=o.then(a=>a?.load),n.ready.catch(T)}}async#a(e,t){let{follow:s}=this.opt,{big:n}=this,r=await(s?e.stat(t,n):e.lstat(t,n)),o=this.needsExact(r)?await(s?e.stat(t,O):e.lstat(t,O)):r;return[r,o]}async#o(e,t,s,n,r){let{absolute:o}=t,{follow:a,noDirRecurse:c}=this.opt,h={stat:s,id:n,type:r};if(r==="SymbolicLink")h.linkpath=await e.readlink(o);else if(r==="Directory"&&!c){if(h.names=await e.readdir(o),!a){let l=await e.lstat(o,this.big);h.changed=!l.isDirectory()||!Ye(s,l)}}else if(r==="File"&&s.size){let l=await e.open(o,"r");try{let d=Number(s.size),p=Se(d);!a&&(!Ye(s,await l.stat(this.big))||wt(s)&&ii(await l.stat(O),n===s?await e.lstat(o,O):n))?h.changed=!0:p>this.maxReadSize?h.handle=l:(h.buf=new Uint8Array(512+p),await Jt(l,h.buf,512,0,d,o))}catch(d){throw await l.close().catch(T),d}h.handle||await l.close()}return h}async*#c(e){let t=await e.ready;if(!t)return;let{stat:s,id:n,type:r,names:o,buf:a,handle:c}=t;if(t.changed)return this.changed(e,r);let h=Number(s.size),l=!1;try{let d=a?a.subarray(512,512+h):c&&this.#l(c,h,e.absolute),p=this.pathEntry(e,s,r,t.linkpath??e.linkpath,d);if(o)for(let w of this.children(e,o,n))this.push(w);await this.opt.onWriteEntry?.(p);let f=a&&p.body===d&&p.size===h;yield*p.encode(this.header,f?a:void 0),f||(yield*ei(p)),l=!0}finally{if(c){t.handle=void 0;let d=c.close();await(l?d:d.catch(T))}}}async*#l(e,t,s){let n=Se(t);for(let r=0;r<t;){let o=new Uint8Array(Math.min(n-r,this.maxReadSize)),a=await Jt(e,o,0,r,t,s);yield o.subarray(0,a-r),r=a}}async*#d(e){let t=this.addedEntry(e);t&&(await this.opt.onWriteEntry?.(t),yield*t.encode(this.header),yield*ei(t))}},Ee=class extends be{#e;constructor(e={}){super(e,"compressSync")}next(){let e=(this.#e??=this.#t()).next();return e.done?{value:void 0,done:!0}:e}return(){return this.ended=!0,this.#e?.return(),{value:void 0,done:!0}}[Symbol.iterator](){return this}*#t(){let{codec:e}=this;if(!e?.compressSync)return yield*this.#i();yield e.compressSync(z([...this.#i()]),this.codecOptions)}*#i(){for(let e;e=this.head;this.shift()){let{item:t}=e;if(t instanceof F){let s=[t];for(let n of s)yield*this.#s(n,s)}else if(!oi(t))yield*this.#n(t);else for(let s of t)yield*this.#n(s)}this.ended=!0,yield new Uint8Array(1024)}*#s(e,t){let s=this.fs,{absolute:n}=e,{follow:r,noDirRecurse:o}=this.opt,{big:a}=this,c;try{c=r?s.statSync(n,a):s.lstatSync(n,a)}catch(m){return this.missing(e,m)}let h=this.needsExact(c)?r?s.statSync(n,O):s.lstatSync(n,O):c,l=this.plan(e,c,h);if(!l)return;let{linkpath:d}=e,p,f,w,u=!1;try{if(l==="SymbolicLink")d=s.readlinkSync(n);else if(l==="Directory"&&!o){let ie=s.readdirSync(n);if(!r){let le=s.lstatSync(n,a);if(!le.isDirectory()||!Ye(c,le))return this.changed(e,l)}t.push(...this.children(e,ie,h))}else if(l==="File"&&c.size){let ie=Number(c.size),le=Se(ie);if(w=s.openSync(n,"r"),!r&&(!Ye(c,s.fstatSync(w,a))||wt(c)&&ii(s.fstatSync(w,O),h===c?s.lstatSync(n,O):h)))return this.changed(e,l);le>this.maxReadSize?f=this.#r(s,w,ie,n):(p=new Uint8Array(512+le),Qt(s,w,p,512,0,ie,n),f=p.subarray(512,512+ie))}let m=this.pathEntry(e,c,l,d,f);this.opt.onWriteEntry?.(m);let v=p&&m.body===f&&m.size===Number(c.size);yield*m.encode(this.header,v?p:void 0),v||(yield*ti(m)),u=!0}finally{if(w!==void 0&&!u)try{s.closeSync(w)}catch{}}w!==void 0&&s.closeSync(w)}*#r(e,t,s,n){let r=Se(s);for(let o=0;o<s;){let a=new Uint8Array(Math.min(r-o,this.maxReadSize)),c=Qt(e,t,a,0,o,s,n);yield a.subarray(0,c-o),o=c}}*#n(e){let t=this.addedEntry(e);t&&(this.opt.onWriteEntry?.(t),yield*t.encode(this.header),yield*ti(t))}};var Re=64*1024,qe=4*Re,Ns=()=>{},gt=(i,e)=>{if(!e?.length)throw new TypeError("no paths specified to add to archive");if(i.file&&!i.fs)throw new TypeError("the file option needs the fs option")},hi=async(i,e,t,s)=>{for(let n=0;n<t;)n+=(await i.write(e,n,t-n,s+n)).bytesWritten},xt=async(i,e,t)=>{let s=new Uint8Array(qe),n=0,r=async()=>{await hi(i,s,n,t),t+=n,n=0};for await(let o of e)(n+o.length>qe||o.length>=Re)&&await r(),o.length>=Re?(await hi(i,o,o.length,t),t+=o.length):(s.set(o,n),n+=o.length);await r()},kt=(i,e,t,s)=>{let n=new Uint8Array(qe),r=0,o=(a,c)=>{for(let h=0;h<c;)h+=i.writeSync(e,a,h,c-h,s+h);s+=c};for(let a of t)(r+a.length>qe||a.length>=Re)&&(o(n,r),r=0),a.length>=Re?o(a,a.length):(n.set(a,r),r+=a.length);o(n,r)},zs=async(i,e,t,s)=>{let n=await e.open(t,"w",s),r=!1;try{await xt(n,i,0),r=!0}finally{let o=n.close();await(r?o:o.catch(Ns))}},Ve=(i,e)=>{let{fs:t,strict:s,onwarn:n,codecs:r,platform:o}=i,a=new ve(i);for(let c of e)if(typeof c!="string"||c.charAt(0)!=="@")a.add(c);else{let h=a.resolve(c.slice(1));a.add(new S(B(t,h,i.maxReadSize),{strict:s,onwarn:n,codecs:r,platform:o,file:h}))}return a.end()},St=(i,e)=>{let{strict:t,onwarn:s,codecs:n,platform:r}=i,o=new Ee(i);for(let a of e)if(typeof a!="string"||a.charAt(0)!=="@")o.add(a);else{let c=o.resolve(a.slice(1));o.add(new b(H(i.fs,c,i.maxReadSize),{strict:t,onwarn:s,codecs:n,platform:r,file:c}))}return o};function re(i,e){let t=y(i);if(!t.file)return gt(t,e),je(Ve(t,e));try{return gt(t,e),zs(Ve(t,e),t.fs,t.file,t.mode||438)}catch(s){return Promise.reject(s)}}function Xe(i,e){let t=y(i);gt(t,e);let{file:s}=t,n=t.fs,r=St(t,e);if(!s)return r;let o=n.openSync(s,"w",t.mode||438);try{kt(n,o,r,0)}catch(a){try{n.closeSync(o)}catch{}throw a}n.closeSync(o)}var Ke=i=>i.length>2&&i.startsWith("./")&&i.charAt(2)!=="/"?i.slice(2):i;var Q=(i,e)=>{let t=a=>Ke(se(a)),s=new Set(i.map(t)),n=new Set(s),r=0;for(let a of s)r=Math.max(r,a.length);let o=a=>{let c=t(a),h=c.charAt(0)==="/"?"/":".",l=!1;for(let d=c.length;d>0;d=c.lastIndexOf("/",d-1)){if(d>r)continue;let p=c.slice(0,d);if(!(p===h||!s.has(p))&&(l=!0,n.delete(p),!n.size))break}return l};return[(a,c)=>{let h=!e||e(a,c);return o(a)&&h},a=>{for(let c of n)x(a,"TAR_ENTRY_ERROR",`${c}: not found in archive`,{path:c})}]},li=()=>new TypeError("list needs input, or file and fs"),Ze=async(i,e)=>{let t=y(i),{input:s,file:n,fs:r,onEntry:o}=t,a=s??(n&&r?B(r,n,t.maxReadSize):void 0);if(!a)throw li();let[c,h]=e?.length?Q(e,t.filter):[];c&&(t.filter=c);let l=new S(a,t);try{for(;;){let d=l.poll();if(d===null)break;d===void 0?await l.fill():o&&await o(d)}}finally{await l.return()}h?.(t)},di=(i,e)=>{let t=y(i),{input:s,file:n,fs:r,onEntry:o}=t,a=s??(n&&r?H(r,n,t.maxReadSize):void 0);if(!a)throw li();let[c,h]=e?.length?Q(e,t.filter):[];c&&(t.filter=c);let l=new b(a,t);for(let d of l)o?.(d);h?.(t)};var Os=()=>{},pi=(i,e)=>{if(!i.file)throw new TypeError("file is required");if(!i.fs)throw new TypeError("the file option needs the fs option");let t=[...i.codecs??[],A];if(e?.length)return[t,...Q(e,i.filter)];if(i.filter)return[t,i.filter];throw new TypeError("no paths specified to delete")},fi=i=>i+"."+Array.from(crypto.getRandomValues(new Uint8Array(16)),e=>e.toString(16).padStart(2,"0")).join("")+".tmp",bt=async(i,e)=>{let t=y(i),[s,n,r]=pi(t,e),{fs:o,file:a,filter:c,maxReadSize:h,...l}=t,d=new Uint8Array(ge(s)),p=0,f=await o.open(a,"r");try{for(let m=1;m>0&&p<d.length;p+=m)m=(await f.read(d,p,d.length-p,p)).bytesRead}finally{await f.close()}let w=(await o.stat(a)).mode&511,u=fi(a);await(await o.open(u,"wx",(w||438)|128)).close();try{await re({...l,fs:o,file:u,mode:w,compress:xe(s,d.subarray(0,p),a),preservePaths:!0,filter:(m,v)=>!n(m,v)},[new S(B(o,a,h),{...l,file:a})]),await o.chmod?.(u,w),r?.(t),await o.rename(u,a)}catch(m){throw await o.unlink(u).catch(Os),m}},ui=(i,e)=>{let t=y(i),[s,n,r]=pi(t,e),{fs:o,file:a,filter:c,maxReadSize:h,...l}=t,d=new Uint8Array(ge(s)),p=0,f=o.openSync(a,"r");try{for(let m=1;m>0&&p<d.length;p+=m)m=o.readSync(f,d,p,d.length-p,p)}finally{o.closeSync(f)}let w=o.statSync(a).mode&511,u=fi(a);o.closeSync(o.openSync(u,"wx",(w||438)|128));try{Xe({...l,fs:o,file:u,mode:w,compress:xe(s,d.subarray(0,p),a),preservePaths:!0,filter:(m,v)=>!n(m,v)},[new b(H(o,a,h),{...l,file:a})]),o.chmodSync?.(u,w),r?.(t),o.renameSync(u,a)}catch(m){try{o.unlinkSync(u)}catch{}throw m}};var oe=class extends Error{path;code;syscall="chdir";constructor(e,t){super(`${t}: Cannot cd into '${e}'`),this.path=e,this.code=t}get name(){return"CwdError"}};var G=class extends Error{path;symlink;syscall="symlink";code="TAR_SYMLINK_ERROR";constructor(e,t){super("TAR_SYMLINK_ERROR: Cannot extract through symbolic link"),this.symlink=e,this.path=t}get name(){return"SymlinkError"}};var mi=i=>{let e=i.mode|448,{uid:t,gid:s}=i;return{mode:e,needChmod:(e&i.umask)!==0,owner:typeof t=="number"&&typeof s=="number"&&(t!==i.processUid||s!==i.processGid)?{uid:t,gid:s}:void 0}},wi=(i,e)=>i.endsWith("/")?i+e:i+"/"+e,yi=(i,e)=>{let t=i.replaceAll("\\","/"),s=[e];for(let n=e.length;!t.endsWith(e.slice(0,n));){if(n=e.lastIndexOf("/",n-1),n<=0)return[e];s.push(e.slice(0,n))}return s},gi=async(i,e,t)=>{let{mode:s,needChmod:n,owner:r}=mi(t),{cwd:o}=t,a=[];if(e===o){let c="ENOTDIR";if(!await i.stat(e).then(l=>l.isDirectory(),l=>(c=l?.code||c,!1)))throw new oe(e,c)}else if(t.preserve){let c=await i.mkdir(e,{mode:s,recursive:!0});c&&(a=yi(c,e))}else{let c=L(o,e).split("/"),h=o;for(let l=0;l<c.length;l++)if(h=wi(h,c[l]),!(await i.lstat(h).catch(()=>{}))?.isDirectory()){try{await i.mkdir(h,{mode:s})}catch(p){let f=await i.lstat(h).catch(w=>{if(!t.unlink)throw w});if(f?.isDirectory())continue;if(f&&!t.unlink)throw f.isSymbolicLink()?new G(h,h+"/"+c.slice(l+1).join("/")):p;try{f&&await i.unlink(h).catch(w=>{if(w?.code!=="ENOENT")throw w}),await i.mkdir(h,{mode:s})}catch(w){if((await i.lstat(h).catch(()=>{}))?.isDirectory())continue;throw w}}a.push(h)}}if(r)for(let c of a)await i.lchown(c,r.uid,r.gid);n&&await i.chmod(e,s)},xi=(i,e,t)=>{let{mode:s,needChmod:n,owner:r}=mi(t),{cwd:o}=t,a=[];if(e===o){let c="ENOTDIR",h=!1;try{h=i.statSync(e).isDirectory()}catch(l){c=l?.code||c}if(!h)throw new oe(e,c)}else if(t.preserve){let c=i.mkdirSync(e,{mode:s,recursive:!0});c&&(a=yi(c,e))}else{let c=L(o,e).split("/"),h=o;for(let l=0;l<c.length;l++){h=wi(h,c[l]);let d;try{d=i.lstatSync(h)}catch{}if(!d?.isDirectory()){try{i.mkdirSync(h,{mode:s})}catch(p){let f=i.lstatSync(h);if(f.isDirectory())continue;if(!t.unlink)throw f.isSymbolicLink()?new G(h,h+"/"+c.slice(l+1).join("/")):p;i.unlinkSync(h),i.mkdirSync(h,{mode:s})}a.push(h)}}}if(r)for(let c of a)i.lchownSync(c,r.uid,r.gid);n&&i.chmodSync(e,s)};var vt=Object.create(null),ki=1e4,ae=new Set,Fs=256,Si=i=>{if(i.length>Fs)return i.normalize("NFD").toLocaleLowerCase("en").toLocaleUpperCase("en");ae.has(i)?ae.delete(i):vt[i]=i.normalize("NFD").toLocaleLowerCase("en").toLocaleUpperCase("en"),ae.add(i);let e=vt[i],t=ae.size-ki;if(t>ki/10){for(let s of ae)if(ae.delete(s),delete vt[s],--t<=0)break}return e};var Ae=class{#e={queue:[],name:""};#t=new Map;#i=new Set;#s;constructor(e=!1){this.#s=e}reserve(e,t){return new Promise((s,n)=>{let r=()=>{t().then(()=>{this.#a(r),s()},o=>{this.#a(r),n(o)})};this.#r(e,r)})}#r(e,t){let s=this.#e,n=new Set,r=new Set;for(let o of this.#s?["win32 parallelization disabled"]:e){let a=this.#s?o:se(Ue(Si(o))),c=s;for(let h of a==="."?[]:a.split("/")){r.add(c);let l=c.kids??=new Map,d=l.get(h);d||l.set(h,d={queue:[],name:h,up:c}),c=d}n.add(c)}for(let o of n)r.delete(o);this.#t.set(t,{dirs:r,paths:n});for(let o of n)o.queue.push(t);for(let{queue:o}of r){let a=o[o.length-1];a instanceof Set?a.add(t):o.push(new Set([t]))}this.#n(t)}#n(e){let{paths:t,dirs:s}=this.#t.get(e);for(let n of t)if(n.queue[0]!==e)return;for(let{queue:n}of s){let r=n[0];if(!(r instanceof Set)||!r.has(e))return}this.#i.add(e),e()}#a(e){let{paths:t,dirs:s}=this.#t.get(e),n=new Set;for(let{queue:r}of t){r.shift();let o=r[0];if(typeof o=="function")n.add(o);else if(o)for(let a of o)n.add(a)}for(let{queue:r}of s){let o=r[0];o.size>1?o.delete(e):(r.shift(),r.length&&n.add(r[0]))}for(let r of t)for(;r.up&&!r.queue.length&&!r.kids?.size;)r.up.kids?.delete(r.name),r=r.up;this.#i.delete(e),this.#t.delete(e);for(let r of n)this.#n(r)}};var bi=(i,e)=>{if(!i)return()=>"w";let{O_CREAT:t,O_TRUNC:s,O_WRONLY:n,O_NOFOLLOW:r,UV_FS_O_FILEMAP:o}=i,a=s|t|n;if(!e){let h=typeof r=="number"?r|a:"w";return()=>h}if(!o)return()=>"w";let c=o|a;return h=>h<524288?c:"w"};var Ps=1024,vi=32768,Us=16,Je=new Set(["File","OldFile","ContiguousFile"]),ce=new Set(["Directory","GNUDumpDir"]),Cs=new Set(["Link","SymbolicLink"]),Ei=(i,e,t)=>i!==void 0?i:e!==void 0&&e===e>>>0?e:t,Te=class{opt;cwd;win32;strip;maxDepth;preservePaths;unlink;keep;newer;noMtime;chmod;uid;gid;preserveOwner;forceChown;processUid;processGid;processUmask;umask;dmode;fmode;writeFlag;resolve;dirname;fatal;constructor(e){let t=this.opt=k(e),s=this.win32=t.platform==="win32";if(this.resolve=s?Ge:C,this.dirname=s?Xt:D,typeof t.cwd!="string")throw new TypeError("cwd is required");let n=s?t.cwd.replaceAll("\\","/"):t.cwd;if(!(s?ke:de)(n))throw new TypeError("cwd must be an absolute path");if(this.cwd=this.resolve(n,""),typeof t.uid=="number"||typeof t.gid=="number"){if(typeof t.uid!="number"||typeof t.gid!="number")throw new TypeError("cannot set owner without number uid and gid");if(t.uid!==t.uid>>>0||t.gid!==t.gid>>>0)throw new TypeError("uid and gid must be unsigned 32-bit integers");if(t.preserveOwner)throw new TypeError("cannot preserve owner in archive and also set owner explicitly");this.uid=t.uid,this.gid=t.gid}this.processUid=t.processUid,this.processGid=t.processGid,this.preserveOwner=t.preserveOwner===void 0&&typeof t.uid!="number"?t.processUid===0:!!t.preserveOwner,this.forceChown=t.forceChown===!0,this.maxDepth=typeof t.maxDepth=="number"?t.maxDepth:Ps,this.strip=Number(t.strip)||0,this.preservePaths=!!t.preservePaths,this.unlink=!!t.unlink,this.keep=!!t.keep,this.newer=!!t.newer,this.noMtime=!!t.noMtime,this.chmod=!!t.chmod,this.processUmask=this.chmod?typeof t.processUmask=="number"?t.processUmask:18:0,this.umask=typeof t.umask=="number"?t.umask:this.processUmask,this.dmode=t.dmode||511&~this.umask,this.fmode=t.fmode||438&~this.umask,this.writeFlag=bi(t.fs.constants,s)}warn(e,t,s={}){(e==="TAR_BAD_ARCHIVE"||e==="TAR_ABORT")&&(s.recoverable=!1),s.cwd=this.cwd,x(this.opt,e,t,s)}readerOptions(){return k(this.opt,{strict:!1,onwarn:(e,t,s)=>this.warn(e,t,s)})}entryError(e,t){if(this.fatal?.error===e||e?.name==="CwdError")throw e;this.warn("TAR_ENTRY_ERROR",e,{entry:t})}fail(e){return this.fatal??={error:e},e}#e(e,t){let s=e[t];if(!s||this.preservePaths)return!0;let[n,r]=We(s),o=r.replaceAll("\\","/").split("/");if(o.includes("..")){if(t==="path"||e.type==="Link")return this.warn("TAR_ENTRY_ERROR",`${t} contains '..'`,{entry:e,[t]:s}),!1;let a=l=>{let d=l.findIndex(p=>p!==".."&&p!=="."&&p!=="");return d!==-1&&l.includes("..",d)};if(a(o)||a(r.split("/")))return this.warn("TAR_ENTRY_ERROR",`${t} contains '..' after a path portion`,{entry:e,[t]:s}),!1;let c=D(W(e.path)),h=W(Ue(c,o.join("/")));if(h.startsWith("../")||h==="..")return this.warn("TAR_ENTRY_ERROR",`${t} escapes extraction directory`,{entry:e,[t]:s}),!1}return n&&(e[t]=r,this.warn("TAR_ENTRY_INFO",`stripping ${n} from absolute ${t}`,{entry:e,[t]:s})),!0}check(e){let t=e.path,s=t.split("/");if(this.strip){if(s.length<this.strip)return!1;if(e.type==="Link"){let c=String(e.linkpath).split("/");if(c.length<this.strip)return!1;e.linkpath=c.slice(this.strip).join("/")}if(s.splice(0,this.strip),s.every(c=>c===""))return!1;e.path=s.join("/")}let{maxDepth:n}=this;if(isFinite(n)&&s.length>n)return this.warn("TAR_ENTRY_ERROR","path excessively deep",{entry:e,path:t,depth:s.length,maxDepth:n}),!1;let{linkpath:r}=e;if(r&&isFinite(n)&&r.split("/").length>n)return this.warn("TAR_ENTRY_ERROR","linkpath excessively deep",{entry:e,path:t,linkpath:r,maxDepth:n}),!1;for(let c of["path","linkpath"]){let{length:h}=e[c]??"";if(h>vi)return this.warn("TAR_ENTRY_ERROR",`${c} excessively long`,{entry:e,path:t,length:h,maxLength:vi}),!1}if(!this.#e(e,"path")||!this.#e(e,"linkpath"))return!1;let{cwd:o}=this,a=this.resolve(o,e.path);if(!this.preservePaths&&a!==o&&!a.startsWith(o.endsWith("/")?o:o+"/"))return this.warn("TAR_ENTRY_ERROR","path escaped extraction target",{entry:e,path:e.path,resolvedPath:a,cwd:o}),!1;if(a===o&&!ce.has(e.type))return!1;if(this.win32){let c=$(a);a=c+ut(a.slice(c.length));let h=$(e.path);e.path=h+ut(e.path.slice(h.length))}if(e.absolute=a,typeof e.mode=="number"&&(e.mode&=511),ce.has(e.type))e.mode&&(e.mode|=448);else if(!Je.has(e.type)&&!Cs.has(e.type))return e.unsupported=!0,this.warn("TAR_ENTRY_UNSUPPORTED",`unsupported entry type: ${e.type}`,{entry:e}),!1;return!0}reservedPaths(e){let{path:t,linkpath:s}=e,{cwd:n}=this,r=this.resolve(n,t);return s?[r,this.resolve(e.type==="SymbolicLink"?this.dirname(r):n,s)]:[r]}mkdirOptions(e){return{uid:this.uid,gid:this.gid,processUid:this.processUid,processGid:this.processGid,umask:this.processUmask,preserve:this.preservePaths,unlink:this.unlink,cwd:this.cwd,mode:e}}owner(e){let t=this.forceChown||this.preserveOwner&&(typeof e.uid=="number"&&e.uid!==this.processUid||typeof e.gid=="number"&&e.gid!==this.processGid)||typeof this.uid=="number"&&this.uid!==this.processUid||typeof this.gid=="number"&&this.gid!==this.processGid,s=Ei(this.uid,e.uid,this.processUid),n=Ei(this.gid,e.gid,this.processGid);return t&&typeof s=="number"&&typeof n=="number"?{uid:s,gid:n}:void 0}times(e){return e.mtime&&!this.noMtime?{atime:e.atime||new Date,mtime:e.mtime}:void 0}skip(e,t){return this.keep||this.newer&&t.mtime>(e.mtime??t.mtime)}isReusable(e,t){return e.type==="File"&&!this.unlink&&t.isFile()&&t.nlink<=1&&!this.win32}linkParts(e,t){let s=String(e.linkpath);return e.type==="Link"?s.split("/"):L(this.cwd,this.resolve(this.dirname(t),s)).split("/")}parentParts(e){let{cwd:t}=this,s=e===t?t:this.dirname(e);return s===t?[]:L(t,s).split("/")}symlinkError(e,t){return new G(e,this.resolve(this.cwd,t.join("/")))}},Ri=i=>i+".DELETE."+Array.from(crypto.getRandomValues(new Uint8Array(16)),e=>e.toString(16).padStart(2,"0")).join(""),Ne=class extends Te{#e;#t;#i;#s=0;#r;#n=!1;#a;constructor(e){super(e),this.#e=this.opt.fs,this.#t=new Ae(this.win32),this.#i=V("jobs",this.opt.jobs,Us)}async extract(e){let t=new S(e,this.readerOptions()),{onEntry:s}=this.opt,n=!!this.opt.transform;try{for(;!this.fatal;){let r=t.poll();if(r===null)break;if(r===void 0){await t.fill();continue}if(s&&await s(r),r.bodyUsed||!this.check(r))continue;let o=[],a=!n;if(a&&Je.has(r.type))for(;;){let h=t.readBody(r);if(h===null)break;if(h===void 0){a=!1;break}o.push(h)}let c=this.#c(r,o,a?void 0:t);for(a||await c;this.#s>=this.#i;)await this.#o()}}catch(r){this.fail(r)}for(await t.return().catch(r=>this.fail(r));this.#s>0;)await this.#o();if(this.fatal){let{error:r}=this.fatal;throw r&&typeof r=="object"&&"tarCode"in r&&Object.assign(r,{cwd:this.cwd}),r}}#o(){return new Promise(e=>{this.#r=e})}#c(e,t,s){return this.#s++,this.#t.reserve(this.reservedPaths(e),async()=>{try{this.fatal||await this.#y(e,t,s)}catch(n){try{this.entryError(n,e)}catch(r){this.fail(r)}}this.#s--,this.#r?.()})}#l(e,t){return gi(this.#e,e,this.mkdirOptions(t))}#d(){return this.#a??=this.#l(this.cwd,this.dmode).then(()=>{this.#n=!0},e=>{throw this.#a=void 0,e})}async#y(e,t,s){let n=this.#e,r=e.absolute,{cwd:o}=this;if(this.#n||await this.#d(),r!==o){let c=this.dirname(r);c!==o&&await this.#l(c,this.dmode)}let a=await n.lstat(r).catch(()=>{});if(!(a&&this.skip(e,a))){if(a&&!this.isReusable(e,a)&&(a.isDirectory()&&ce.has(e.type)?this.chmod&&e.mode&&(a.mode&4095)!==e.mode&&await n.chmod(r,e.mode):r!==o&&(a.isDirectory()?await n.rmdir(r):await this.#x(r))),Je.has(e.type))return this.#u(e,r,t,s);if(ce.has(e.type))await this.#p(e,r);else{await this.#f(this.linkParts(e,r));let c=String(e.linkpath);e.type==="Link"?await n.link(this.resolve(o,c),r):await n.symlink(c,r)}await this.#f(this.parentParts(r))}}async#x(e){let t=this.#e;if(!this.win32)return t.unlink(e);let s=Ri(e);await t.rename(e,s),await t.unlink(s)}async#f(e){if(this.preservePaths)return;let t=this.cwd;for(let s of e){t=this.resolve(t,s);let n=await this.#e.lstat(t).catch(()=>{});if(!n)return;if(n.isSymbolicLink())throw this.symlinkError(t,e)}}async#p(e,t){let s=this.#e;await this.#l(t,e.mode??this.dmode);let n=this.times(e);n&&await s.lutimes(t,n.atime,n.mtime).catch(()=>{});let r=this.owner(e);r&&await s.lchown(t,r.uid,r.gid).catch(()=>{})}async#u(e,t,s,n){let r=this.#e,o=await r.open(t,this.writeFlag(e.size),e.mode??this.fmode);try{if(await this.#f(this.parentParts(t)),n)await this.#w(e,s,n,o);else for(let h of s)await o.write(h);let a=this.times(e);if(a){let{atime:h,mtime:l}=a;await o.utimes(h,l).catch(async d=>{await r.utimes(t,h,l).catch(()=>{throw d})})}let c=this.owner(e);if(c){let{uid:h,gid:l}=c;await o.chown(h,l).catch(async d=>{await r.chown(t,h,l).catch(()=>{throw d})})}}catch(a){throw await o.close().catch(()=>{}),a}await o.close()}async#w(e,t,s,n){let r=0,o=async()=>{if(r<t.length)return t[r++];try{for(;;){let f=s.readBody(e);if(f!==void 0)return f;await s.fill()}}catch(f){throw this.fail(f)}},a=this.opt.transform?.(e);if(!a){let f,w;try{for(let u;(u=await o())&&(await f,!w);)f=n.write(u).then(()=>{},m=>{w={error:m}})}finally{await f}if(w)throw w.error;return}let c=a.writable.getWriter(),h=a.readable.getReader(),l,d=async f=>{l??={error:f},await h.cancel(f).catch(()=>{}),await c.abort(f).catch(()=>{})},p=(async()=>{try{for(let f;f=await o();)await c.write(f);await c.close()}catch(f){await d(f)}})();try{for(;;){let{done:f,value:w}=await h.read();if(f)break;await n.write(w)}}catch(f){await d(f)}if(await p,l)throw l.error}},ze=class extends Te{#e;#t=!1;constructor(e){super(e),this.#e=this.opt.fs}extract(e){let t=new b(e,this.readerOptions()),{onEntry:s}=this.opt;try{for(let n of t)if(s?.(n),!n.bodyUsed&&this.check(n))try{this.#s(n,t)}catch(r){this.entryError(r,n)}}catch(n){throw n&&typeof n=="object"&&"tarCode"in n&&Object.assign(n,{cwd:this.cwd}),n}}#i(e,t){xi(this.#e,e,this.mkdirOptions(t))}#s(e,t){let s=this.#e,n=e.absolute,{cwd:r}=this;if(this.#t||(this.#i(r,this.dmode),this.#t=!0),n!==r){let a=this.dirname(n);a!==r&&this.#i(a,this.dmode)}let o;try{o=s.lstatSync(n)}catch{}if(!(o&&this.skip(e,o))){if(o&&!this.isReusable(e,o)&&(o.isDirectory()&&ce.has(e.type)?this.chmod&&e.mode&&(o.mode&4095)!==e.mode&&s.chmodSync(n,e.mode):n!==r&&(o.isDirectory()?s.rmdirSync(n):this.#r(n))),Je.has(e.type))return this.#o(e,n,t);if(ce.has(e.type))this.#a(e,n);else{this.#n(this.linkParts(e,n));let a=String(e.linkpath);e.type==="Link"?s.linkSync(this.resolve(r,a),n):s.symlinkSync(a,n)}this.#n(this.parentParts(n))}}#r(e){let t=this.#e;if(!this.win32)return t.unlinkSync(e);let s=Ri(e);t.renameSync(e,s),t.unlinkSync(s)}#n(e){if(this.preservePaths)return;let t=this.cwd;for(let s of e){t=this.resolve(t,s);let n;try{n=this.#e.lstatSync(t)}catch{return}if(n.isSymbolicLink())throw this.symlinkError(t,e)}}#a(e,t){let s=this.#e;this.#i(t,e.mode??this.dmode);let n=this.times(e);if(n)try{s.lutimesSync(t,n.atime,n.mtime)}catch{}let r=this.owner(e);if(r)try{s.lchownSync(t,r.uid,r.gid)}catch{}}#o(e,t,s){let n=this.#e,r=n.openSync(t,this.writeFlag(e.size),e.mode??this.fmode);try{this.#n(this.parentParts(t));let o=this.opt.transform?.(e);for(;;){let h;try{h=s.readBody(e)}catch(l){throw this.fail(l)}if(!h)break;n.writeSync(r,o?o(h):h)}let a=this.times(e);if(a){let{atime:h,mtime:l}=a;try{n.futimesSync(r,h,l)}catch(d){try{n.utimesSync(t,h,l)}catch{throw d}}}let c=this.owner(e);if(c){let{uid:h,gid:l}=c;try{n.fchownSync(r,h,l)}catch(d){try{n.chownSync(t,h,l)}catch{throw d}}}}catch(o){try{n.closeSync(r)}catch{}throw o}n.closeSync(r)}};var Ai=()=>new TypeError("extract needs input or file"),Qe=async(i,e)=>{let t=y(i),s=t.input??(t.file?B(t.fs,t.file,t.maxReadSize):void 0);if(!s)throw Ai();let[n,r]=e?.length?Q(e,t.filter):[];n&&(t.filter=n),await new Ne(t).extract(s),r?.(t)},Ti=(i,e)=>{let t=y(i),s=t.input??(t.file?H(t.fs,t.file,t.maxReadSize):void 0);if(!s)throw Ai();let[n,r]=e?.length?Q(e,t.filter):[];n&&(t.filter=n),new ze(t).extract(s),r?.(t)};var Ni=(/* unused pure expression or super */ null && (64*1024)),zi=(/* unused pure expression or super */ null && ({})),Ds=()=>{},et=()=>new Error("cannot append to compressed archives"),Oi=(i,e)=>{let{file:t}=i;if(!t)throw new TypeError("file is required");if(i.gzip||i.brotli||i.zstd||t.endsWith(".br")||t.endsWith(".tbr"))throw new TypeError(et().message);if(!e?.length)throw new TypeError("no paths specified to add/replace")},Oe=class{buf=new Uint8Array(Ni);pos=0;#e;#t;#i;#s;constructor(e,t=[],s){this.#e=e,this.#i=[...t,A],this.#s=s,this.#t=new I({filter:()=>!1,onwarn:()=>{throw zi}})}get position(){return this.#t.position}get want(){return Math.min(Ni,this.#e-this.pos)}push(e){let t=this.buf.subarray(0,e);if(this.pos===0&&this.#i.some(r=>r.detect(t)))throw et();let s=this.#t;this.pos+=e;let n=0;s.push(t);try{for(let r;r=s.next();){if(r.type!=="entry")return!1;let{entry:o}=r;if(n=s.offset+512*Math.ceil(o.size/512),n>this.#e)return!1;o.mtime&&this.#s?.set(o.path,o.mtime)}this.pos<n&&(s.skipBody(),this.pos=n)}catch(r){if(r!==zi)throw r;return!1}return e>0&&this.pos<this.#e}},he=async(i,e)=>{let t=y(i);Oi(t,e);let{fs:s,file:n}=t,r=Ve(t,e);if(r.codec)throw new TypeError(et().message);let o=await s.open(n,"r+").catch(c=>{if(c?.code!=="ENOENT")throw c;return s.open(n,"w+",t.mode||438)}),a=!1;try{let{size:c}=await o.stat(),h=new Oe(c,t.codecs,t.mtimeCache);for(;h.push((await o.read(h.buf,0,h.want,h.pos)).bytesRead););await xt(o,r,h.position),a=!0}finally{let c=o.close();await(a?c:c.catch(Ds))}},tt=(i,e)=>{let t=y(i);Oi(t,e);let{fs:s,file:n}=t,r=St(t,e);if(r.codec)throw new TypeError(et().message);let o;try{o=s.openSync(n,"r+")}catch(a){if(a?.code!=="ENOENT")throw a;o=s.openSync(n,"w+",t.mode||438)}try{let{size:a}=s.fstatSync(o),c=new Oe(a,t.codecs,t.mtimeCache);for(;c.push(s.readSync(o,c.buf,0,c.want,c.pos)););kt(s,o,r,c.position)}catch(a){try{s.closeSync(o)}catch{}throw a}s.closeSync(o)};var Ls=(i,e)=>{let t=e.getTime(),s=i.getTime();return(t%1e3===0?Math.floor(s/1e3)*1e3:s)>t},Ms=(i,e)=>{let t=Ke(e);return i.get(e)??i.get(t)??(t.charAt(0)==="/"?void 0:i.get("./"+t))},Fi=i=>{let{filter:e}=i,t=i.mtimeCache??new Map;return{...i,mtimeCache:t,filter:(s,n)=>{if(e&&!e(s,n))return!1;if("isDirectory"in n&&n.isDirectory())return!0;let r=Ms(t,s);return!r||!n.mtime||Ls(n.mtime,r)}}},it=(i,e)=>he(Fi(i),e),Pi=(i,e)=>tt(Fi(i),e);var st=64*1024,nt=(i,e=!1,t)=>{let s,n,r=!1,o=!1,a,c,h=e?new Uint8Array(st):void 0,l=0,d=u=>new Promise(m=>{a=m,i.write(u,()=>m())}),p=async u=>{l&&await d(u.subarray(0,l)),l=0},f=()=>{o=!0,a?.(),c?.()},w=()=>{f(),i.destroy()};return i.pause(),i.on("data",u=>{o||(t?.(u),t=void 0,r=!1,i.pause(),s.enqueue(u))}),i.on("end",()=>{o||s.close()}),i.on("error",u=>{s.error(u),n.error(u),f()}),i.on("close",f),{readable:new ReadableStream({start:u=>{s=u},pull:()=>{r=!0,c?.(),i.resume()},cancel:u=>{n.error(u),w()}},{highWaterMark:0}),writable:new WritableStream({start:u=>{n=u;let{signal:m}=u;m.addEventListener("abort",()=>{s.error(m.reason),w()})},write:async u=>{h?(l+u.length>st&&await p(h),u.length>st?await d(u):(h.set(u,l),l+=u.length)):await d(u),!r&&!o&&await new Promise(m=>c=m)},close:async()=>{h&&await p(h),await new Promise(u=>{a=u,i.end()})}})}},Hs=i=>i>=external_node_buffer_namespaceObject.constants.MAX_LENGTH?{}:{maxOutputLength:Math.max(1,Math.floor(i))},Et=(i,e,t,s,n)=>({...i,decompress:()=>nt(t({chunkSize:st})),compress:r=>nt(e(r),!0),decompressSync:(r,{maxOutputLength:o})=>{try{return n(r,Hs(o))}catch(a){throw a?.code!=="ERR_BUFFER_TOO_LARGE"?a:new Error(`max decompression ratio exceeded: the output is larger than ${o} bytes`)}},compressSync:s}),Ui=i=>{i[9]=255},Rt=(i=external_node_zlib_namespaceObject_0)=>{let{createBrotliCompress:e,createBrotliDecompress:t,brotliCompressSync:s,brotliDecompressSync:n,createZstdCompress:r,createZstdDecompress:o,zstdCompressSync:a,zstdDecompressSync:c}=i,l=[{...Et({name:"gzip",headLength:2,detect:d=>d[0]===31&&d[1]===139},i.createGzip,i.createGunzip,i.gzipSync,i.gunzipSync),compress:({portable:d,...p}={})=>nt(i.createGzip(p),!0,d?Ui:void 0),compressSync:(d,{portable:p,...f}={})=>{let w=i.gzipSync(d,f);return p&&Ui(w),w}}];return e&&t&&s&&n&&l.push(Et({name:"brotli",headLength:0,detect:()=>!1,extensions:[".tar.br",".tbr"]},e,t,s,n)),r&&o&&a&&c&&l.push(Et({name:"zstd",headLength:4,detect:d=>d[0]===40&&d[1]===181&&d[2]===47&&d[3]===253},r,o,a,c)),l};var ee=(/* unused pure expression or super */ null && (Gs)),te=(/* unused pure expression or super */ null && ($s)),js=process.platform==="win32"?"win32":"posix",Ys=Rt(),g=(i,e,t)=>{let s=y(i);return s.fs??=e,s.platform??=js,s.codecs=[...s.codecs??[],...Ys],t&&(s.cwd=Ws(s.cwd??""),s.processUid??=process.getuid?.(),s.processGid??=process.getgid?.(),s.processUname??={}.USER,s.chmod&&(s.processUmask??=process.umask())),s},Lo=(i,e={})=>pt(i,g(e,ee,!1)),Mo=(i,e={})=>jt(i,g(e,te,!1)),_o=(i,e)=>Ze(g(i,ee,!1),e),Io=(i,e)=>di(g(i,te,!1),e),Bo=(i,e)=>Qe(g(i,ee,!0),e),Ho=(i,e)=>Ti(g(i,te,!0),e);function $o(i,e){return re(g(i,ee,!0),e)}function Go(i,e){return Xe(g(i,te,!0),e)}var Wo=(i,e)=>he(g(i,ee,!0),e),jo=(i,e)=>tt(g(i,te,!0),e),Yo=(i,e)=>it(g(i,ee,!0),e),qo=(i,e)=>Pi(g(i,te,!0),e),Vo=(i,e)=>bt(g(i,ee,!1),e),Xo=(i,e)=>ui(g(i,te,!1),e);

;// ./app/utils/MiscUtils.js
/* unused harmony import specifier */ var MiscUtils_Errors;
/* unused harmony import specifier */ var MiscUtils_fs;
/* unused harmony import specifier */ var tar;
/* unused harmony import specifier */ var childProcess;
/* unused harmony import specifier */ var electron;
/* unused harmony import specifier */ var path;
/* unused harmony import specifier */ var MiscUtils_os;







function MiscUtils_uuid() {
    return (+new Date() + Math.floor(Math.random() * 999999)).toString(36);
}
function MiscUtils_uuidRand() {
    let id = "";
    for (let i = 0; i < 4; i++) {
        id += Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
    }
    return id;
}
function nonce() {
    let nonce = '';
    for (let i = 0; i < 8; i++) {
        nonce += Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
    }
    return nonce;
}
function titleCase(str) {
    return str
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}
function shuffle(n) {
    let i = n.length, j;
    while (i != 0) {
        j = Math.floor(Math.random() * i);
        i--;
        [n[i], n[j]] = [n[j], n[i]];
    }
    return n;
}
function objectIdNil(objId) {
    return !objId || objId == '000000000000000000000000';
}
function zeroPad(num, width) {
    if (num < Math.pow(10, width)) {
        return ('0'.repeat(width - 1) + num).slice(-width);
    }
    return num.toString();
}
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
function formatAmount(amount) {
    if (!amount) {
        return '-';
    }
    return '$' + (amount / 100).toFixed(2);
}
function formatBytes(bytes, decimals = 2) {
    if (!bytes) {
        return '0B';
    }
    let k = 1024;
    let dm = decimals < 0 ? 0 : decimals;
    let sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    let i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + sizes[i];
}
function formatDate(dateData) {
    if (!dateData || dateData === '0001-01-01T00:00:00Z') {
        return '';
    }
    let date;
    if (dateData instanceof String) {
        date = new Date(dateData);
    }
    else {
        date = new Date(0);
        date.setUTCSeconds(dateData);
    }
    let str = '';
    let hours = date.getHours();
    let period = 'AM';
    if (hours > 12) {
        period = 'PM';
        hours -= 12;
    }
    else if (hours === 0) {
        hours = 12;
    }
    let day;
    switch (date.getDay()) {
        case 0:
            day = 'Sun';
            break;
        case 1:
            day = 'Mon';
            break;
        case 2:
            day = 'Tue';
            break;
        case 3:
            day = 'Wed';
            break;
        case 4:
            day = 'Thu';
            break;
        case 5:
            day = 'Fri';
            break;
        case 6:
            day = 'Sat';
            break;
    }
    let month;
    switch (date.getMonth()) {
        case 0:
            month = 'Jan';
            break;
        case 1:
            month = 'Feb';
            break;
        case 2:
            month = 'Mar';
            break;
        case 3:
            month = 'Apr';
            break;
        case 4:
            month = 'May';
            break;
        case 5:
            month = 'Jun';
            break;
        case 6:
            month = 'Jul';
            break;
        case 7:
            month = 'Aug';
            break;
        case 8:
            month = 'Sep';
            break;
        case 9:
            month = 'Oct';
            break;
        case 10:
            month = 'Nov';
            break;
        case 11:
            month = 'Dec';
            break;
    }
    str += day + ' ';
    str += date.getDate() + ' ';
    str += month + ' ';
    str += date.getFullYear() + ', ';
    str += hours + ':';
    str += zeroPad(date.getMinutes(), 2) + ':';
    str += zeroPad(date.getSeconds(), 2) + ' ';
    str += period;
    return str;
}
function formatDateLess(dateData) {
    if (!dateData || dateData === '0001-01-01T00:00:00Z') {
        return '';
    }
    let date;
    if (dateData instanceof String) {
        date = new Date(dateData);
    }
    else {
        date = new Date(0);
        date.setUTCSeconds(dateData);
    }
    let str = '';
    let hours = date.getHours();
    let period = 'AM';
    if (hours > 12) {
        period = 'PM';
        hours -= 12;
    }
    else if (hours === 0) {
        hours = 12;
    }
    let month;
    switch (date.getMonth()) {
        case 0:
            month = 'Jan';
            break;
        case 1:
            month = 'Feb';
            break;
        case 2:
            month = 'Mar';
            break;
        case 3:
            month = 'Apr';
            break;
        case 4:
            month = 'May';
            break;
        case 5:
            month = 'Jun';
            break;
        case 6:
            month = 'Jul';
            break;
        case 7:
            month = 'Aug';
            break;
        case 8:
            month = 'Sep';
            break;
        case 9:
            month = 'Oct';
            break;
        case 10:
            month = 'Nov';
            break;
        case 11:
            month = 'Dec';
            break;
    }
    str += month + ' ';
    str += date.getDate() + ' ';
    str += date.getFullYear() + ', ';
    str += hours + ':';
    str += zeroPad(date.getMinutes(), 2);
    str += period;
    return str;
}
function formatDateShort(dateData) {
    if (!dateData || dateData === '0001-01-01T00:00:00Z') {
        return '';
    }
    let date;
    if (dateData instanceof String) {
        date = new Date(dateData);
    }
    else {
        date = new Date(0);
        date.setUTCSeconds(dateData);
    }
    let curDate = new Date();
    let month;
    switch (date.getMonth()) {
        case 0:
            month = 'Jan';
            break;
        case 1:
            month = 'Feb';
            break;
        case 2:
            month = 'Mar';
            break;
        case 3:
            month = 'Apr';
            break;
        case 4:
            month = 'May';
            break;
        case 5:
            month = 'Jun';
            break;
        case 6:
            month = 'Jul';
            break;
        case 7:
            month = 'Aug';
            break;
        case 8:
            month = 'Sep';
            break;
        case 9:
            month = 'Oct';
            break;
        case 10:
            month = 'Nov';
            break;
        case 11:
            month = 'Dec';
            break;
    }
    let str = month + ' ' + date.getDate();
    if (date.getFullYear() !== curDate.getFullYear()) {
        str += ' ' + date.getFullYear();
    }
    return str;
}
function formatDateShortTime(dateData) {
    if (!dateData || dateData === '0001-01-01T00:00:00Z') {
        return '';
    }
    let date;
    if (dateData instanceof String) {
        date = new Date(dateData);
    }
    else {
        date = new Date(0);
        date.setUTCSeconds(dateData);
    }
    let curDate = new Date();
    let month;
    switch (date.getMonth()) {
        case 0:
            month = 'Jan';
            break;
        case 1:
            month = 'Feb';
            break;
        case 2:
            month = 'Mar';
            break;
        case 3:
            month = 'Apr';
            break;
        case 4:
            month = 'May';
            break;
        case 5:
            month = 'Jun';
            break;
        case 6:
            month = 'Jul';
            break;
        case 7:
            month = 'Aug';
            break;
        case 8:
            month = 'Sep';
            break;
        case 9:
            month = 'Oct';
            break;
        case 10:
            month = 'Nov';
            break;
        case 11:
            month = 'Dec';
            break;
    }
    let str = month + ' ' + date.getDate();
    if (date.getFullYear() !== curDate.getFullYear()) {
        str += ' ' + date.getFullYear();
    }
    else if (date.getMonth() === curDate.getMonth() &&
        date.getDate() === curDate.getDate()) {
        let hours = date.getHours();
        let period = 'AM';
        if (hours > 12) {
            period = 'PM';
            hours -= 12;
        }
        else if (hours === 0) {
            hours = 12;
        }
        str = hours + ':';
        str += zeroPad(date.getMinutes(), 2) + ':';
        str += zeroPad(date.getSeconds(), 2) + ' ';
        str += period;
    }
    return str;
}
function MiscUtils_exec(path, ...args) {
    return new Promise((resolve) => {
        childProcess.execFile(path, args, (err, stdout, stderr) => {
            if (err) {
                err = new MiscUtils_Errors.ExecError(err, "Utils: Exec error", { path: path, args: args, stdout: stdout, stderr: stderr });
            }
            resolve({
                stdout: stdout,
                stderr: stderr,
                error: err,
            });
        });
    });
}
function MiscUtils_fileExists(path) {
    return new Promise((resolve) => {
        MiscUtils_fs.stat(path, (err, stat) => {
            if (!err) {
                resolve(true);
            }
            else {
                resolve(false);
            }
        });
    });
}
function MiscUtils_fileSize(path) {
    return new Promise((resolve) => {
        MiscUtils_fs.stat(path, (err, stat) => {
            if (err || !stat) {
                resolve(0);
            }
            resolve(stat.size || 0);
        });
    });
}
function MiscUtils_fileDelete(path) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.exists(path, (exists) => {
            if (!exists) {
                resolve();
                return;
            }
            MiscUtils_fs.unlink(path, (err) => {
                if (err) {
                    err = new MiscUtils_Errors.WriteError(err, "Utils: Failed to delete file", { path: path });
                    reject(err);
                    return;
                }
                resolve();
            });
        });
    });
}
function MiscUtils_fileRead(path) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.readFile(path, "utf-8", (err, data) => {
            if (err) {
                err = new MiscUtils_Errors.ReadError(err, "Utils: Failed to read file", { path: path });
                reject(err);
                return;
            }
            resolve(data);
        });
    });
}
function MiscUtils_fileWrite(path, data) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.writeFile(path, data, (err) => {
            if (err) {
                err = new MiscUtils_Errors.WriteError(err, "Utils: Failed to write file", { path: path });
                reject(err);
                return;
            }
            resolve();
        });
    });
}
function MiscUtils_fileRename(src, dst) {
    return new Promise((resolve, reject) => {
        let attempt = 0;
        let rename = () => {
            MiscUtils_fs.rename(src, dst, (err) => {
                if (!err) {
                    resolve();
                    return;
                }
                if (MiscUtils_os.platform() === "win32" && attempt < 20 && (err.code === "EPERM" || err.code === "EACCES" ||
                    err.code === "EBUSY")) {
                    attempt += 1;
                    setTimeout(rename, attempt * 5);
                    return;
                }
                reject(err);
            });
        };
        rename();
    });
}
async function MiscUtils_fileWriteAtomic(pth, data) {
    let tmpPth = pth + "." + nonce() + ".tmp";
    try {
        let file = await MiscUtils_fs.promises.open(tmpPth, "wx", 0o600);
        try {
            await file.writeFile(data);
            await file.sync();
        }
        finally {
            await file.close();
        }
        await MiscUtils_fileRename(tmpPth, pth);
    }
    catch (err) {
        try {
            await MiscUtils_fs.promises.unlink(tmpPth);
        }
        catch { }
        throw new MiscUtils_Errors.WriteError(err, "Utils: Failed to write file", { path: pth });
    }
}
function fileDeleteStale(pth, ttl) {
    MiscUtils_fs.stat(pth, (err, stats) => {
        if (err || !stats) {
            return;
        }
        if (Date.now() - stats.mtimeMs > ttl) {
            MiscUtils_fs.unlink(pth, () => { });
        }
    });
}
function expandPath(pth) {
    if (!pth) {
        return pth;
    }
    if (pth === "~") {
        return MiscUtils_os.homedir();
    }
    if (pth.startsWith("~/") || pth.startsWith("~\\")) {
        return path.join(MiscUtils_os.homedir(), pth.substring(2));
    }
    return pth;
}
function collapsePath(pth) {
    if (!pth) {
        return pth;
    }
    let home = MiscUtils_os.homedir();
    if (pth === home) {
        return "~";
    }
    if (pth.startsWith(home + path.sep) || pth.startsWith(home + "/")) {
        let rel = pth.substring(home.length + 1);
        return "~/" + rel.split(path.sep).join("/");
    }
    return pth;
}
function fileChmod(pth, mode) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.chmod(pth, mode, (err) => {
            if (err) {
                err = new MiscUtils_Errors.WriteError(err, "Utils: Failed to chmod file", { path: pth });
                reject(err);
                return;
            }
            resolve();
        });
    });
}
function dirMake(pth) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.mkdir(pth, { recursive: true }, (err) => {
            if (err) {
                err = new MiscUtils_Errors.WriteError(err, "Utils: Failed to make directory", { path: pth });
                reject(err);
                return;
            }
            resolve();
        });
    });
}
function fileReaddir(pth) {
    return new Promise((resolve, reject) => {
        MiscUtils_fs.readdir(pth, (err, filenames) => {
            if (err) {
                err = new MiscUtils_Errors.ReadError(err, "Utils: Failed to read directory", { path: pth });
                reject(err);
                return;
            }
            resolve(filenames);
        });
    });
}
function fileStat(pth) {
    return new Promise((resolve) => {
        MiscUtils_fs.stat(pth, (err, stats) => {
            if (err) {
                resolve(null);
                return;
            }
            resolve(stats);
        });
    });
}
function sleep(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}
function uriFromPath(pth) {
    const pathName = path.resolve(pth).replace(/\\/g, "/");
    return encodeURI("file://" + (pathName.charAt(0) !== "/" ?
        "/" + pathName : pathName));
}
function MiscUtils_encryptAvailable() {
    return new Promise((resolve, reject) => {
        try {
            let evt = electron.ipcRenderer.invoke("processing", "encryptable");
            evt.then((resp) => {
                if (!resp) {
                    let err = new MiscUtils_Errors.ParseError(null, "Utils: Failed to check encryption support e1");
                    reject(err);
                }
                else if (resp[0]) {
                    let err = new MiscUtils_Errors.ParseError(resp[0], "Utils: Failed to check encryption support e2");
                    reject(err);
                }
                else {
                    resolve(resp[1]);
                }
            }).catch((err) => {
                err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to check encryption support e3");
                reject(err);
            });
        }
        catch (err) {
            err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to check encryption support e4");
            reject(err);
        }
    });
}
function MiscUtils_encryptString(decData) {
    return new Promise((resolve, reject) => {
        try {
            let evt = electron.ipcRenderer.invoke("processing", "encrypt", decData);
            evt.then((resp) => {
                if (!resp) {
                    let err = new MiscUtils_Errors.ParseError(null, "Utils: Failed to encrypt string e1");
                    reject(err);
                }
                else if (resp[0]) {
                    let err = new MiscUtils_Errors.ParseError(resp[0], "Utils: Failed to encrypt string e2");
                    reject(err);
                }
                else {
                    resolve(resp[1]);
                }
            }).catch((err) => {
                err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to encrypt string e3");
                reject(err);
            });
        }
        catch (err) {
            err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to encrypt string e4");
            reject(err);
        }
    });
}
function MiscUtils_decryptString(encData) {
    return new Promise((resolve, reject) => {
        try {
            let evt = electron.ipcRenderer.invoke("processing", "decrypt", encData);
            evt.then((resp) => {
                if (!resp) {
                    let err = new MiscUtils_Errors.ParseError(null, "Utils: Failed to decrypt string e1");
                    reject(err);
                }
                else if (resp[0]) {
                    let err = new MiscUtils_Errors.ParseError(resp[0], "Utils: Failed to decrypt string e2");
                    reject(err);
                }
                else {
                    resolve(resp[1]);
                }
            }).catch((err) => {
                err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to decrypt string e3");
                reject(err);
            });
        }
        catch (err) {
            err = new MiscUtils_Errors.ParseError(err, "Utils: Failed to decrypt string e4");
            reject(err);
        }
    });
}
function tarRead(pth) {
    let files = [];
    return tar.list({
        file: pth,
        onEntry: async (entry) => {
            files.push({
                path: entry.path,
                data: await entry.text(),
            });
        },
    }).then(() => {
        return files;
    }).catch((err) => {
        throw new MiscUtils_Errors.ReadError(err, "Utils: Failed to read tar file", { path: pth });
    });
}

;// ./main/Service.js








let showConnect = false;
let socket;
let callbacks = [];
let Service_winDrive = 'C:\\';
let Service_systemDrv = (external_process_default()).env.SYSTEMDRIVE;
if (Service_systemDrv) {
    Service_winDrive = Service_systemDrv + '\\';
}
function sync() {
    return new Promise(async (resolve) => {
        try {
            await load();
        }
        catch (err) {
            error(err);
            resolve(false);
            return;
        }
        get("/status")
            .set("Auth-Token", token)
            .set("User-Agent", "pritunl")
            .end()
            .then((resp) => {
            if (resp.status === 200) {
                let data = resp.jsonPassive();
                if (data) {
                    resolve(data.status);
                }
                else {
                    resolve(false);
                }
            }
            else {
                resolve(false);
            }
        }, (err) => {
            error(err);
            resolve(false);
        });
    });
}
function version() {
    return new Promise(async (resolve) => {
        try {
            await load();
        }
        catch (err) {
            error(err);
            resolve("");
            return;
        }
        get("/state")
            .set("Auth-Token", token)
            .set("User-Agent", "pritunl")
            .end()
            .then((resp) => {
            if (resp.status === 200) {
                let data = resp.jsonPassive();
                if (data) {
                    resolve(data.version || "");
                }
                else {
                    resolve("");
                }
            }
            else {
                resolve("");
            }
        }, (err) => {
            error(err);
            resolve("");
        });
    });
}
function wakeup() {
    return new Promise(async (resolve) => {
        try {
            await load();
        }
        catch (err) {
            error(err);
            resolve(false);
            return;
        }
        post("/wakeup")
            .set("Auth-Token", token)
            .set("User-Agent", "pritunl")
            .end()
            .then((resp) => {
            if (resp.status === 200) {
                resolve(true);
            }
            else {
                resolve(false);
            }
        }, (err) => {
            error(err);
            resolve(false);
        });
    });
}
function cleanup() {
    return new Promise(async (resolve) => {
        try {
            await load();
        }
        catch (err) {
            error(err);
            resolve(false);
            return;
        }
        post("/cleanup")
            .set("Auth-Token", token)
            .set("User-Agent", "pritunl")
            .end()
            .then((resp) => {
            if (resp.status === 200) {
                resolve(true);
            }
            else {
                resolve(false);
            }
        }, (err) => {
            error(err);
            resolve(false);
        });
    });
}
let authAttempts = 0;
let connAttempts = 0;
let dialogShown = false;
let curSocket = "";
function connect() {
    let socketId = MiscUtils_uuid();
    curSocket = socketId;
    return new Promise(async (resolve, reject) => {
        try {
            await load();
        }
        catch (err) {
        }
        if (!token) {
            if (authAttempts > 20) {
                if (!dialogShown) {
                    dialogShown = true;
                    external_electron_default().dialog.showMessageBox(null, {
                        type: "error",
                        buttons: ["Retry", "Exit"],
                        title: "Pritunl - Service Error (6729",
                        message: "Unable to authenticate communication with " +
                            "background service, try restarting computer",
                    }).then(function (evt) {
                        if (evt.response == 0) {
                            authAttempts = 0;
                            connAttempts = 0;
                            dialogShown = false;
                            connect();
                        }
                        else {
                            external_electron_default().app.quit();
                        }
                    });
                }
            }
            else {
                authAttempts += 1;
                setTimeout(() => {
                    connect();
                }, 500);
            }
            return;
        }
        resolve();
        let reconnected = false;
        let wsHost = "";
        let headers = {
            "User-Agent": "pritunl",
            "Auth-Token": token,
        };
        if (unix) {
            wsHost = unixWsHost;
            headers["Host"] = "unix";
        }
        else {
            wsHost = webWsHost;
        }
        let reconnect = () => {
            setTimeout(() => {
                if (reconnected) {
                    return;
                }
                reconnected = true;
                if (connAttempts > 30) {
                    if (!dialogShown) {
                        dialogShown = true;
                        external_electron_default().dialog.showMessageBox(null, {
                            type: "error",
                            buttons: ["Retry", "Exit"],
                            title: "Pritunl - Service Error (8362)",
                            message: "Unable to establish communication with " +
                                "background service, try restarting computer",
                        }).then(function (evt) {
                            if (evt.response == 0) {
                                authAttempts = 0;
                                connAttempts = 0;
                                dialogShown = false;
                                connect();
                            }
                            else {
                                external_electron_default().app.quit();
                            }
                        });
                    }
                }
                else {
                    connAttempts += 1;
                }
                connect();
            }, 1000);
        };
        socket = new wrapper(wsHost + "/events", {
            headers: headers,
        });
        socket.on("open", () => {
            if (socketId !== curSocket) {
                return;
            }
            connAttempts = 0;
            if (showConnect) {
                showConnect = false;
                console.log("Events: Service reconnected");
                if (mainWindow && !mainWindow.isDestroyed()) {
                    mainWindow.webContents.send("event.reconnected");
                }
            }
        });
        socket.on("error", (err) => {
            if (socketId !== curSocket) {
                return;
            }
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("event.error", err.toString());
            }
            console.error("Events: Socket error " + err);
            showConnect = true;
            reconnect();
        });
        socket.on("onerror", (err) => {
            if (socketId !== curSocket) {
                return;
            }
            console.error("Events: Socket error " + err);
            showConnect = true;
            reconnect();
        });
        socket.on("close", () => {
            if (socketId !== curSocket) {
                return;
            }
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("event.closed");
            }
            showConnect = true;
            reconnect();
        });
        socket.on("message", (dataBuf) => {
            if (socketId !== curSocket) {
                return;
            }
            let dataStr = dataBuf.toString();
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.webContents.send("event", dataStr);
            }
            let data = JSON.parse(dataStr);
            for (let callback of callbacks) {
                callback(data);
            }
        });
    });
}
function send(msg) {
    if (socket) {
        socket.send(msg);
    }
}
function subscribe(callback) {
    callbacks.push(callback);
}

;// ./main/Config.js






class ConfigData {
    constructor() {
        this.window_width = 0;
        this.window_height = 0;
        this.disable_tray_icon = flatpak;
        this.classic_interface = false;
        this.safe_storage = false;
        this.transparent_window = false;
        this.frameless = null;
        this.theme = "dark";
        this.editor_theme = "";
    }
    _load(data) {
        if (data["disable_tray_icon"] !== undefined) {
            this.disable_tray_icon = data["disable_tray_icon"];
        }
        if (data["classic_interface"] !== undefined) {
            this.classic_interface = data["classic_interface"];
        }
        if (data["safe_storage"] !== undefined) {
            this.safe_storage = data["safe_storage"];
        }
        if (data["transparent_window"] !== undefined) {
            this.transparent_window = data["transparent_window"];
        }
        if (data["theme"] !== undefined) {
            this.theme = data["theme"];
        }
        if (data["editor_theme"] !== undefined) {
            this.editor_theme = data["editor_theme"];
        }
        if (data["window_width"] !== undefined) {
            this.window_width = data["window_width"];
        }
        if (data["window_height"] !== undefined) {
            this.window_height = data["window_height"];
        }
        if (data["frameless"] !== undefined) {
            this.frameless = data["frameless"];
        }
    }
    path() {
        return external_path_default().join(external_electron_default().app.getPath("userData"), "pritunl.json");
    }
    load() {
        return new Promise((resolve) => {
            external_fs_default().readFile(this.path(), "utf-8", (err, data) => {
                if (err) {
                    if (err.code !== "ENOENT") {
                        err = new ReadError(err, "Config: Read error");
                        error(err);
                    }
                    resolve();
                    return;
                }
                let configData = {};
                if (data) {
                    try {
                        configData = JSON.parse(data);
                    }
                    catch (err) {
                        err = new ReadError(err, "Config: Parse error");
                        error(err);
                        configData = {};
                    }
                }
                this._load(configData);
                resolve();
            });
        });
    }
    save(opts) {
        let data = {
            disable_tray_icon: opts["disable_tray_icon"],
            classic_interface: opts["classic_interface"],
            safe_storage: opts["safe_storage"],
            transparent_window: opts["transparent_window"],
            window_width: opts["window_width"],
            window_height: opts["window_height"],
            frameless: opts["frameless"],
            theme: opts["theme"],
            editor_theme: opts["editor_theme"],
        };
        return new Promise((resolve, reject) => {
            this.load().then(() => {
                if (data.disable_tray_icon === undefined) {
                    data.disable_tray_icon = this.disable_tray_icon;
                }
                if (data.classic_interface === undefined) {
                    data.classic_interface = this.classic_interface;
                }
                if (data.safe_storage === undefined) {
                    data.safe_storage = this.safe_storage;
                }
                if (data.transparent_window === undefined) {
                    data.transparent_window = this.transparent_window;
                }
                if (data.window_width === undefined) {
                    data.window_width = this.window_width;
                }
                if (data.theme === undefined) {
                    data.theme = this.theme;
                }
                if (data.editor_theme === undefined) {
                    data.editor_theme = this.editor_theme;
                }
                if (data.frameless === undefined) {
                    data.frameless = this.frameless;
                }
                this._load(data);
                external_fs_default().writeFile(this.path(), JSON.stringify(data), (err) => {
                    if (err) {
                        err = new ReadError(err, "Config: Write error");
                        error(err);
                    }
                    resolve();
                });
            });
        });
    }
}
const Config = new ConfigData();
/* harmony default export */ const main_Config = (Config);

// EXTERNAL MODULE: external "crypto"
var external_crypto_ = __webpack_require__(982);
var external_crypto_default = /*#__PURE__*/__webpack_require__.n(external_crypto_);
;// ./main/Tpm.js








let deviceAuthPath = external_path_default().join("/", "Applications", "Pritunl.app", "Contents", "Resources", "Pritunl Device Authentication");
if (external_process_default().argv.indexOf("--dev") !== -1) {
    deviceAuthPath = external_path_default().join(__dirname, "..", "..", "..", "service_macos", "Pritunl Device Authentication");
}
const clientId = external_crypto_default().randomBytes(16).toString("hex");
const procTimeout = 10000;
const maxProcs = 4;
let procs = {};
function claim(requestId) {
    return post("/tpm/request/" + requestId + "/claim")
        .set("Auth-Token", token)
        .set("User-Agent", "pritunl")
        .send({
        client_id: clientId,
    })
        .end()
        .then((resp) => {
        if (resp.status === 200) {
            return true;
        }
        if (resp.status !== 409 && resp.status !== 404) {
            let err = new RequestError(null, "Tpm: Claim request error", {
                request_id: requestId,
                reponse_status: resp.status,
                data: resp.data,
            });
            error(err);
        }
        return false;
    }, (err) => {
        err = new RequestError(err, "Tpm: Claim request error", {
            request_id: requestId,
        });
        error(err);
        return false;
    });
}
function complete(requestId, result) {
    post("/tpm/request/" + requestId)
        .set("Auth-Token", token)
        .set("User-Agent", "pritunl")
        .send({
        client_id: clientId,
        key_data: result.key_data,
        public_key: result.public_key,
        signature: result.signature,
        error: result.error,
    })
        .end()
        .then((resp) => {
        if (resp.status != 200) {
            let err = new RequestError(null, "Tpm: Result request error", {
                request_id: requestId,
                reponse_status: resp.status,
                data: resp.data,
            });
            error(err);
        }
    }, (err) => {
        err = new RequestError(err, "Tpm: Result request error", {
            request_id: requestId,
        });
        error(err);
    });
}
function fail(requestId, err) {
    error(err);
    complete(requestId, {
        error: err.message,
    });
}
function procWritable(proc) {
    return proc.exitCode === null && proc.signalCode === null &&
        !proc.killed && !!proc.stdin && !proc.stdin.destroyed &&
        proc.stdin.writable;
}
function handle(type, data) {
    if (!data || !data.request_id) {
        let err = new RequestError(null, "Tpm: Secure enclave event missing request id", {
            event_type: type,
        });
        error(err);
        return;
    }
    claim(data.request_id).then((claimed) => {
        if (!claimed) {
            return;
        }
        run(type, data);
    });
}
function run(type, data) {
    let requestId = data.request_id;
    if (Object.keys(procs).length >= maxProcs) {
        fail(requestId, new ProcessError(null, "Tpm: Too many secure enclave processes", {
            request_id: requestId,
            count: Object.keys(procs).length,
        }));
        return;
    }
    let proc = external_child_process_default().execFile(deviceAuthPath);
    let stderr = "";
    let done = false;
    procs[requestId] = proc;
    let timeout = setTimeout(() => {
        timeout = null;
        if (proc.exitCode !== null || proc.signalCode !== null) {
            return;
        }
        let err = new ProcessError(null, "Tpm: Secure enclave process timed out", {
            request_id: requestId,
        });
        error(err);
        proc.kill("SIGINT");
    }, procTimeout);
    proc.on("error", (err) => {
        if (done) {
            return;
        }
        done = true;
        fail(requestId, new ProcessError(err, "Tpm: Secure enclave exec error", {
            request_id: requestId,
        }));
    });
    proc.stdin.on("error", (err) => {
        if (done) {
            return;
        }
        done = true;
        fail(requestId, new ProcessError(err, "Tpm: Secure enclave stdin error", {
            request_id: requestId,
        }));
    });
    proc.stdout.on("error", (err) => {
        err = new ProcessError(err, "Tpm: Secure enclave stdout error", {
            request_id: requestId,
        });
        error(err);
    });
    proc.stderr.on("error", (err) => {
        err = new ProcessError(err, "Tpm: Secure enclave stderr error", {
            request_id: requestId,
        });
        error(err);
    });
    proc.stderr.on("data", (data) => {
        stderr += data;
    });
    proc.on("close", (code, signal) => {
        if (procs[requestId] === proc) {
            delete procs[requestId];
        }
        if (timeout) {
            clearTimeout(timeout);
            timeout = null;
        }
        if (done) {
            return;
        }
        done = true;
        fail(requestId, new ProcessError(null, "Tpm: Secure enclave process exited without result", {
            request_id: requestId,
            exit_code: code,
            signal: signal,
            output: stderr,
        }));
    });
    let outBuffer = "";
    proc.stdout.on("data", (data) => {
        outBuffer += data;
        let lines = outBuffer.split("\n");
        outBuffer = lines.pop();
        for (let line of lines) {
            line = line.trim();
            if (!line || done) {
                continue;
            }
            let dataObj;
            try {
                dataObj = JSON.parse(line);
            }
            catch {
                done = true;
                fail(requestId, new ParseError(null, "Tpm: Failed to parse secure enclave output", {
                    request_id: requestId,
                    line: line,
                }));
                return;
            }
            if (type === "tpm_open") {
                done = true;
                complete(requestId, {
                    key_data: dataObj.key_data,
                    public_key: dataObj.public_key,
                });
                proc.stdin.end();
            }
            else if (dataObj.signature) {
                done = true;
                complete(requestId, {
                    signature: dataObj.signature,
                });
            }
        }
    });
    if (!procWritable(proc)) {
        done = true;
        fail(requestId, new ProcessError(null, "Tpm: Secure enclave process not writable", {
            request_id: requestId,
        }));
        return;
    }
    proc.stdin.write(JSON.stringify({
        "key_data": data.key_data || "",
    }) + "\n");
    if (type === "tpm_sign") {
        proc.stdin.write(JSON.stringify({
            "sign_data": data.sign_data,
        }) + "\n");
    }
}

;// ./main/Daemon.js









let helperPath = external_path_default().join(external_path_default().dirname((external_process_default()).execPath), "pritunl-service-helper");
let approvalShown = false;
let restarted = false;
function Daemon_sleep(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}
async function Daemon_status() {
    let output = await exec(helperPath, "status");
    if (output.error) {
        error(output.error);
        return "";
    }
    return output.stdout.trim();
}
async function register() {
    let output = await exec(helperPath, "register");
    if (output.error) {
        error(output.error);
    }
}
async function unregister() {
    let output = await exec(helperPath, "unregister");
    if (output.error) {
        error(output.error);
    }
}
async function openSettings() {
    let output = await exec(helperPath, "open-settings");
    if (output.error) {
        error(output.error);
    }
}
function ping() {
    return new Promise((resolve) => {
        get("/ping")
            .set("Auth-Token", token)
            .set("User-Agent", "pritunl")
            .end()
            .then((resp) => {
            resolve(resp.status === 200);
        }, () => {
            resolve(false);
        });
    });
}
async function waitService(timeout) {
    let delay = 500;
    let elapsed = 0;
    while (elapsed < timeout) {
        if (!token) {
            try {
                await load();
            }
            catch (err) {
            }
        }
        if (token && await ping()) {
            return true;
        }
        await Daemon_sleep(delay);
        elapsed += delay;
        delay = Math.min(Math.floor(delay * 1.5), 3000);
    }
    return false;
}
function showApproval() {
    if (approvalShown) {
        return;
    }
    approvalShown = true;
    external_electron_default().dialog.showMessageBox(null, {
        type: "info",
        buttons: ["Open Login Items Settings"],
        title: "Pritunl Client - Service Approval Required",
        message: "The Pritunl background service must be enabled " +
            "to use Pritunl Client. Approve the Background Items " +
            "notification or open System Settings > " +
            "General > Login Items & Extensions and enable Pritunl " +
            "under Allow in the Background.",
    }).then((evt) => {
        approvalShown = false;
        if (evt.response === 0) {
            openSettings();
        }
    });
}
async function approve() {
    showApproval();
    let state = await Daemon_status();
    while (state === "requiresApproval") {
        await Daemon_sleep(1000);
        state = await Daemon_status();
    }
    return state;
}
async function restart() {
    if (!token || !await ping()) {
        error("Daemon: Skipping service restart, " +
            "service not running");
        return;
    }
    await unregister();
    await Daemon_sleep(1000);
    await register();
    let state = await Daemon_status();
    info("Daemon: Service state after restart '" + state + "'");
    if (state === "requiresApproval") {
        state = await approve();
    }
    if (state === "enabled") {
        await waitService(6000);
    }
}
async function ensure() {
    if ((external_process_default()).platform !== "darwin" || !production ||
        !smAppService) {
        return;
    }
    let state = await Daemon_status();
    info("Daemon: Service state '" + state + "'");
    if (state === "") {
        return;
    }
    if (state === "notRegistered" || state === "notFound") {
        await register();
        state = await Daemon_status();
        info("Daemon: Service register state '" + state + "'");
    }
    if (state === "requiresApproval") {
        state = await approve();
        info("Daemon: Service approval state '" + state + "'");
    }
    if (state !== "enabled") {
        error("Daemon: Failed to register service " +
            "(state: " + state + ")");
        return;
    }
    if (await waitService(6000)) {
        return;
    }
    warning("Daemon: Service enabled but not running, " +
        "re-registering service");
    await register();
    state = await Daemon_status();
    info("Daemon: Service run state '" + state + "'");
    if (state === "requiresApproval") {
        state = await approve();
    }
    if (await waitService(6000)) {
        return;
    }
    warning("Daemon: Service enabled but not running, " +
        "waiting for user approval");
    showApproval();
    for (let i = 0; i < 10; i++) {
        state = await Daemon_status();
        if (state === "requiresApproval") {
            showApproval();
        }
        if (await waitService(6000)) {
            return;
        }
    }
    error("Daemon: Timed out waiting for service to start");
}
async function checkUpgrade() {
    if ((external_process_default()).platform !== "darwin" || !production ||
        !smAppService) {
        return;
    }
    let serviceVer = await version();
    let appVer = external_electron_default().app.getVersion();
    if (!serviceVer || serviceVer === appVer || restarted) {
        return;
    }
    restarted = true;
    info("Daemon: Service version mismatch, restarting service " +
        "(app: " + appVer + " service: " + serviceVer + ")");
    await restart();
}

;// ./app/utils/SyncUtils.js
const bodyLimit = 8388608;
const confLimit = 4194304;
const nameLimit = 256;
const textLimit = 16384;
const idLimit = 256;
const keyLimit = 32768;
const blockNames = ["ca", "tls-auth", "tls-crypt", "cert", "key"];
const blockReg = /^[ \t]*<([a-zA-Z-]+)>([ \t]|$)/;
const hostReg = new RegExp("^https://" +
    "([a-zA-Z0-9._-]{1,253}|\\[[a-fA-F0-9:.]{2,45}\\])(:[0-9]{1,5})?$");
const pemHeadReg = /^-----BEGIN ([A-Z0-9 ]+)-----$/;
const pemFootReg = /^-----END ([A-Z0-9 ]+)-----$/;
const base64Reg = /^[a-zA-Z0-9+\/]+={0,2}$/;
const boxKeyReg = /^[a-zA-Z0-9+\/]{43}=$/;
const kemKeyReg = /^[a-zA-Z0-9+\/]{2091}=$/;
function filterChars(str, limit, reg) {
    if (str.length > limit) {
        str = str.substring(0, limit);
    }
    return str.replace(reg, "");
}
function filterText(str, limit) {
    if (str.length > limit) {
        str = str.substring(0, limit);
    }
    return str.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ufffd]/g, "");
}
function filterPem(str) {
    return filterChars(str, keyLimit, /[^a-zA-Z0-9+\/=\- ]/g);
}
function filterBase64(str) {
    return filterChars(str, keyLimit, /[^a-zA-Z0-9+\/=\-_]/g);
}
function filterId(str) {
    return filterChars(str, idLimit, /[^a-zA-Z0-9:\-_]/g);
}
function filterHost(str) {
    return filterChars(str, nameLimit, /[^a-zA-Z0-9\-.:_]/g);
}
function filterToken(str) {
    return filterChars(str, nameLimit, /[^a-zA-Z0-9\-=_@.:\/#*+?^~]/g);
}
function filterName(str) {
    return filterText(str, nameLimit).replace(/[\n\t]/g, " ").replace(/^ +| +$/g, "");
}
function parseConf(data) {
    if (data.length > confLimit) {
        throw new Error("Sync configuration exceeds size limit");
    }
    let conf = {
        header: "",
        lines: [],
        blocks: {},
    };
    let block = "";
    let headerFound = false;
    let headerOpen = false;
    for (let line of filterText(data, confLimit).split("\n")) {
        if (block) {
            if (line.replace(/^[ \t]+/, "").startsWith("</" + block + ">")) {
                block = "";
                continue;
            }
            conf.blocks[block].push(filterPem(line));
            continue;
        }
        if (!headerFound && line === "#{") {
            headerFound = true;
            headerOpen = true;
        }
        if (headerOpen) {
            if (line.startsWith("#")) {
                if (line === "#}") {
                    headerOpen = false;
                }
                conf.header += line.substring(1);
                continue;
            }
            headerOpen = false;
        }
        let match = blockReg.exec(line);
        if (match && blockNames.indexOf(match[1].toLowerCase()) !== -1) {
            block = match[1].toLowerCase();
            if (!conf.blocks[block]) {
                conf.blocks[block] = [];
            }
            continue;
        }
        if (/[<>]/.test(line) || !line.replace(/[ \t]/g, "")) {
            continue;
        }
        conf.lines.push(line);
    }
    return conf;
}
function blockData(conf, name) {
    let lines = conf.blocks[name] || [];
    let empty = true;
    for (let line of lines) {
        if (line.replace(/ /g, "")) {
            empty = false;
            break;
        }
    }
    if (empty) {
        return "";
    }
    return "<" + name + ">\n" + lines.join("\n") + "\n</" + name + ">\n";
}
function mergeConf(curConf, newConf) {
    let uvId = "";
    let uvName = "";
    let keyDirection = false;
    for (let line of curConf.lines) {
        if (line.startsWith("setenv UV_ID ")) {
            uvId = line;
        }
        else if (line.startsWith("setenv UV_NAME ")) {
            uvName = line;
        }
        else if (line.startsWith("key-direction")) {
            keyDirection = true;
        }
    }
    let output = "";
    let hasRemote = false;
    for (let line of newConf.lines) {
        if (line.startsWith("setenv UV_ID ")) {
            line = uvId;
        }
        else if (line.startsWith("setenv UV_NAME ")) {
            line = uvName;
        }
        else if (line.startsWith("remote ")) {
            hasRemote = true;
        }
        else if (line.startsWith("key-direction")) {
            keyDirection = false;
        }
        if (!line) {
            continue;
        }
        output += line + "\n";
    }
    let ca = blockData(newConf, "ca");
    if (!hasRemote || !ca) {
        throw new Error("Sync configuration missing remote or ca");
    }
    let cert = blockData(newConf, "cert");
    if (!cert) {
        cert = blockData(curConf, "cert");
    }
    if (keyDirection) {
        output += "key-direction 1\n";
    }
    output += ca;
    output += blockData(curConf, "tls-auth");
    output += blockData(curConf, "tls-crypt");
    output += cert;
    output += blockData(curConf, "key");
    return output;
}
function fieldStr(data, key) {
    let val = data[key];
    if (val === undefined || val === null) {
        return "";
    }
    if (typeof val !== "string") {
        throw new Error("Sync configuration invalid " + key);
    }
    return val;
}
function fieldBool(data, key) {
    let val = data[key];
    if (val === undefined || val === null) {
        return false;
    }
    if (typeof val !== "boolean") {
        throw new Error("Sync configuration invalid " + key);
    }
    return val;
}
function fieldInt(data, key) {
    let val = data[key];
    if (val === undefined || val === null) {
        return 0;
    }
    if (typeof val !== "number" || !Number.isSafeInteger(val)) {
        throw new Error("Sync configuration invalid " + key);
    }
    return val;
}
function fieldStrs(data, key) {
    let val = data[key];
    if (val === undefined || val === null) {
        return [];
    }
    if (!Array.isArray(val)) {
        throw new Error("Sync configuration invalid " + key);
    }
    let strs = [];
    for (let item of val) {
        if (item === undefined || item === null) {
            strs.push("");
        }
        else if (typeof item !== "string") {
            throw new Error("Sync configuration invalid " + key);
        }
        else {
            strs.push(item);
        }
    }
    return strs;
}
function fieldObj(data, key) {
    let val = data[key];
    if (val === undefined || val === null) {
        return null;
    }
    if (typeof val !== "object" || Array.isArray(val)) {
        throw new Error("Sync configuration invalid " + key);
    }
    return val;
}
function filterConf(data) {
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
        throw new Error("Sync configuration header invalid");
    }
    let remotesData;
    let remotes = fieldObj(data, "remotes_data");
    if (remotes) {
        remotesData = {};
        for (let host of Object.keys(remotes)) {
            let remote = fieldObj(remotes, host);
            let priority = 0;
            if (remote) {
                priority = fieldInt(remote, "priority");
            }
            if (!host || host === "__proto__" || filterHost(host) !== host) {
                continue;
            }
            remotesData[host] = {
                priority: priority,
            };
        }
    }
    let syncHosts = [];
    for (let syncHost of fieldStrs(data, "sync_hosts")) {
        if (hostReg.test(syncHost)) {
            syncHosts.push(syncHost);
        }
    }
    let publicKey = [];
    for (let line of fieldStrs(data, "server_public_key")) {
        line = filterPem(line);
        if (line) {
            publicKey.push(line);
        }
    }
    if (publicKey.length) {
        let head = pemHeadReg.exec(publicKey[0].replace(/ +$/, ""));
        let foot = pemFootReg.exec(publicKey[publicKey.length - 1].replace(/ +$/, ""));
        let body = publicKey.slice(1, -1).join("").replace(/ /g, "");
        if (!head || !foot || head[1] !== foot[1] ||
            body.length % 4 !== 0 || !base64Reg.test(body)) {
            throw new Error("Sync configuration invalid server_public_key");
        }
    }
    let boxPublicKey = filterBase64(fieldStr(data, "server_box_public_key"));
    if (boxPublicKey && !boxKeyReg.test(boxPublicKey)) {
        throw new Error("Sync configuration invalid server_box_public_key");
    }
    let kemPublicKey = [];
    for (let line of fieldStrs(data, "server_kem_public_key")) {
        line = filterBase64(line);
        if (line) {
            kemPublicKey.push(line);
        }
    }
    if (kemPublicKey.length && !kemKeyReg.test(kemPublicKey.join(""))) {
        throw new Error("Sync configuration invalid server_kem_public_key");
    }
    return {
        name: filterName(fieldStr(data, "name")),
        wg: fieldBool(data, "wg"),
        organization_id: filterId(fieldStr(data, "organization_id")),
        organization: filterName(fieldStr(data, "organization")),
        server_id: filterId(fieldStr(data, "server_id")),
        server: filterName(fieldStr(data, "server")),
        user_id: filterId(fieldStr(data, "user_id")),
        user: filterName(fieldStr(data, "user")),
        pre_connect_msg: filterText(fieldStr(data, "pre_connect_msg"), textLimit),
        remotes_data: remotesData,
        hide_ovpn: fieldBool(data, "hide_ovpn"),
        dynamic_firewall: fieldBool(data, "dynamic_firewall"),
        geo_sort: filterToken(fieldStr(data, "geo_sort")),
        force_connect: fieldBool(data, "force_connect"),
        device_auth: fieldBool(data, "device_auth"),
        sso_auth: fieldBool(data, "sso_auth"),
        password_mode: filterId(fieldStr(data, "password_mode")),
        token: fieldBool(data, "token"),
        token_ttl: fieldInt(data, "token_ttl"),
        disable_reconnect: fieldBool(data, "disable_reconnect"),
        restrict_client: fieldBool(data, "restrict_client"),
        sync_hosts: syncHosts.length ? syncHosts : undefined,
        sync_hash: filterId(fieldStr(data, "sync_hash")) || undefined,
        server_public_key: publicKey.length ? publicKey : undefined,
        server_box_public_key: boxPublicKey || undefined,
        server_kem_public_key: kemPublicKey.length ? kemPublicKey : undefined,
    };
}
function merge(curData, data) {
    let curConf = parseConf(curData);
    let newConf = parseConf(data);
    let conf = null;
    if (newConf.header) {
        let header;
        try {
            header = JSON.parse(newConf.header);
        }
        catch (err) {
            throw new Error("Sync configuration header invalid");
        }
        conf = filterConf(header);
    }
    return {
        conf: conf,
        data: mergeConf(curConf, newConf),
    };
}

;// ./main/ProfileSync.js









function profilesPath() {
    return external_path_default().join(external_electron_default().app.getPath("userData"), "profiles");
}
function New(self) {
    self.confPath = function () {
        return external_path_default().join(profilesPath(), this.id + ".conf");
    };
    self.dataPath = function () {
        return external_path_default().join(profilesPath(), this.id + ".ovpn");
    };
    self.exportConf = function () {
        return JSON.stringify({
            name: this.name,
            wg: this.wg,
            last_mode: this.last_mode,
            organization_id: this.organization_id,
            organization: this.organization,
            server_id: this.server_id,
            server: this.server,
            user_id: this.user_id,
            user: this.user,
            pre_connect_msg: this.pre_connect_msg,
            remotes_data: this.remotes_data,
            hide_ovpn: this.hide_ovpn,
            dynamic_firewall: this.dynamic_firewall,
            geo_sort: this.geo_sort,
            force_connect: this.force_connect,
            device_auth: this.device_auth,
            disable_reconnect_local: this.disable_reconnect_local,
            disable_gateway: this.disable_gateway,
            disable_dns: this.disable_dns,
            dco: this.dco,
            debug_output: this.debug_output,
            force_dns: this.force_dns,
            sso_auth: this.sso_auth,
            password_mode: this.password_mode,
            token: this.token,
            token_ttl: this.token_ttl,
            disable_reconnect: this.disable_reconnect,
            restrict_client: this.restrict_client,
            disabled: this.disabled,
            sync_time: this.sync_time,
            sync_hosts: this.sync_hosts,
            sync_hash: this.sync_hash,
            sync_secret: this.sync_secret,
            sync_token: this.sync_token,
            server_public_key: this.server_public_key,
            server_box_public_key: this.server_box_public_key,
            server_kem_public_key: this.server_kem_public_key,
            registration_key: this.registration_key,
            key_data: this.key_data,
        });
    };
    self.upsertConf = function (data) {
        this.name = data.name || this.name;
        this.wg = data.wg || false;
        this.organization_id = data.organization_id || this.organization_id;
        this.organization = data.organization || this.organization;
        this.server_id = data.server_id || this.server_id;
        this.server = data.server || this.server;
        this.user_id = data.user_id || this.user_id;
        this.user = data.user || this.user;
        this.pre_connect_msg = data.pre_connect_msg;
        this.remotes_data = data.remotes_data;
        this.hide_ovpn = data.hide_ovpn;
        this.dynamic_firewall = data.dynamic_firewall;
        this.geo_sort = data.geo_sort;
        this.force_connect = data.force_connect;
        this.device_auth = data.device_auth;
        this.sso_auth = data.sso_auth;
        this.password_mode = data.password_mode;
        this.token = data.token;
        this.token_ttl = data.token_ttl;
        this.disable_reconnect = data.disable_reconnect;
        this.restrict_client = data.restrict_client;
        this.sync_hosts = data.sync_hosts || this.sync_hosts;
        this.sync_hash = data.sync_hash || this.sync_hash;
        this.server_public_key = data.server_public_key ||
            this.server_public_key;
        this.server_box_public_key = data.server_box_public_key ||
            this.server_box_public_key;
        this.server_kem_public_key = data.server_kem_public_key ||
            this.server_kem_public_key;
    };
    self.encryptKey = async function (data) {
        let encryptionAvailable = encryptAvailable();
        if (!encryptionAvailable) {
            return data;
        }
        let sIndex;
        let eIndex;
        let keyData = "";
        sIndex = data.indexOf("<tls-auth>");
        eIndex = data.indexOf("</tls-auth>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 12);
            data = data.substring(0, sIndex) + data.substring(eIndex + 12, data.length);
        }
        sIndex = data.indexOf("<tls-crypt>");
        eIndex = data.indexOf("</tls-crypt>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 13);
            data = data.substring(0, sIndex) + data.substring(eIndex + 13, data.length);
        }
        sIndex = data.indexOf("<key>");
        eIndex = data.indexOf("</key>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 7);
            data = data.substring(0, sIndex) + data.substring(eIndex + 7, data.length);
        }
        if (!keyData) {
            if (platform === "darwin") {
                let resp = await exec("/usr/bin/security", "find-generic-password", "-w", "-s", "pritunl", "-a", this.id);
                if (resp.error) {
                    return data;
                }
                keyData = new Buffer(resp.stdout.replace("\n", ""), "base64").toString();
            }
            if (!keyData) {
                return data;
            }
        }
        this.key_data = encryptString(keyData);
        await this.writeConf();
        if (platform === "darwin") {
            exec("/usr/bin/security", "delete-generic-password", "-s", "pritunl", "-a", this.id);
        }
        return data;
    };
    self.extractKey = async function (data) {
        let sIndex;
        let eIndex;
        let keyData = "";
        sIndex = data.indexOf("<tls-auth>");
        eIndex = data.indexOf("</tls-auth>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 12);
        }
        sIndex = data.indexOf("<tls-crypt>");
        eIndex = data.indexOf("</tls-crypt>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 13);
        }
        sIndex = data.indexOf("<key>");
        eIndex = data.indexOf("</key>\n");
        if (sIndex > 0 && eIndex > 0) {
            keyData += data.substring(sIndex, eIndex + 7);
        }
        if (!keyData) {
            if (this.key_data) {
                return data;
            }
            if (platform === "darwin") {
                let resp = await exec("/usr/bin/security", "find-generic-password", "-w", "-s", "pritunl", "-a", this.id);
                if (resp.error) {
                    let err = new ReadError(resp.error, "ProfileSync: Failed to get key from keychain");
                    error(err);
                    return data;
                }
                data += new Buffer(resp.stdout.replace("\n", ""), "base64").toString();
            }
        }
        return data;
    };
    self.readData = async function () {
        let data = "";
        try {
            data = await fileRead(this.dataPath());
        }
        catch (err) {
            error(err);
            return "";
        }
        for (let line of data.split("\n")) {
            if (line.startsWith("setenv UV_NAME")) {
                let lineSpl = line.split(" ");
                this.uv_name = lineSpl[lineSpl.length - 1];
                break;
            }
        }
        if (this.key_data) {
            let decKeyData = decryptString(this.key_data);
            data += decKeyData;
        }
        else if (platform === "darwin") {
            data = await this.extractKey(data);
        }
        return data;
    };
    self.writeConf = function () {
        return fileWriteAtomic(this.confPath(), this.exportConf());
    };
    self.writeData = async function (data) {
        let newData;
        if (!main_Config.safe_storage) {
            newData = await this.extractKey(data);
        }
        else {
            newData = await this.encryptKey(data);
        }
        await fileWriteAtomic(this.dataPath(), newData);
    };
    self._importSync = async function (data) {
        let curData = await this.readData();
        if (!curData) {
            throw new ReadError(null, "ProfileSync: Failed to read profile data for sync", { profile_id: this.id });
        }
        let syncData = merge(curData, data);
        if (syncData.conf) {
            this.sync_time = Math.round(Date.now() / 1000);
            this.upsertConf(syncData.conf);
            await this.writeConf();
        }
        await this.writeData(syncData.data);
    };
    self._sync = function (bodyStr) {
        return new Promise((resolve, reject) => {
            let syncData;
            try {
                syncData = JSON.parse(bodyStr);
            }
            catch (err) {
                err = new ReadError(err, "ProfileSync: Failed to parse sync body");
                reject(err);
                return;
            }
            if (!syncData.signature || !syncData.conf) {
                resolve("");
                return;
            }
            let confSignature = external_crypto_default().createHmac("sha512", this.sync_secret).update(syncData.conf).digest("base64");
            if (confSignature !== syncData.signature) {
                let err = new ReadError(null, "ProfileSync: Failed to sync profile, signature invalid");
                reject(err);
                return;
            }
            resolve(syncData.conf);
        });
    };
    self.sync = async function (bodyStr) {
        let syncData;
        try {
            syncData = await this._sync(bodyStr);
        }
        catch (err) {
            error(err);
            return;
        }
        if (syncData) {
            try {
                await this._importSync(syncData);
            }
            catch (err) {
                err = new ReadError(err, "ProfileSync: Failed to parse profile sync", { profile_id: this.id });
                error(err);
                return;
            }
            info("ProfileSync: Synced profile '" + this.id +
                "' from gateway");
        }
    };
    return self;
}
function ProfileSync_handle(id, bodyStr) {
    handleSync(id, bodyStr).catch((err) => {
        error(new ReadError(err, "ProfileSync: Failed to sync profile"));
    });
}
async function handleSync(id, bodyStr) {
    if (!id || !bodyStr) {
        return;
    }
    let confStr;
    try {
        confStr = await fileRead(external_path_default().join(profilesPath(), id + ".conf"));
    }
    catch (err) {
        return;
    }
    let confData;
    try {
        confData = JSON.parse(confStr);
    }
    catch (err) {
        error(new ReadError(err, "ProfileSync: Failed to parse profile conf"));
        return;
    }
    if (!confData.sync_secret) {
        return;
    }
    let prfl = New(confData);
    prfl.id = id;
    await prfl.sync(bodyStr);
}

;// ./main/Main.js













let tray;
let awaken;
let ready;
let readyError;
let main;
let windowSize;
if ((external_electron_default()).app.dock) {
    external_electron_default().app.dock.hide();
}
external_process_default().on("uncaughtException", function (error) {
    let errorMsg;
    if (error && error.stack) {
        errorMsg = error.stack;
    }
    else {
        errorMsg = String(error);
    }
    if (!ready) {
        readyError = errorMsg;
        return;
    }
    external_electron_default().dialog.showMessageBox(null, {
        type: "error",
        buttons: ["Exit"],
        title: "Pritunl Client - Process Error",
        message: "Error occured in main process:\n\n" + errorMsg,
    }).then(function () {
        external_electron_default().app.quit();
    });
});
external_process_default().on("unhandledRejection", function (error) {
    let errorMsg = String(error);
    if (!ready) {
        readyError = errorMsg;
        return;
    }
    external_electron_default().dialog.showMessageBox(null, {
        type: "error",
        buttons: ["Exit"],
        title: "Pritunl Client - Process Error",
        message: "Error occured in main process:\n\n" + errorMsg,
    }).then(function () {
        external_electron_default().app.quit();
    });
});
if (flatpakError) {
    readyError = flatpakError;
}
if (!external_electron_default().app.requestSingleInstanceLock()) {
    external_electron_default().app.quit();
}
else {
    external_electron_default().app.on("second-instance", () => {
        if (ready) {
            let main = new Main();
            main.run();
        }
    });
}
external_electron_default().ipcMain.handle("processing", (evt, msg, data) => {
    if (msg === "encrypt") {
        let encData = external_electron_default().safeStorage.encryptString(data).toString("base64");
        return [null, encData];
    }
    else if (msg === "decrypt") {
        let encData = new Buffer(data, "base64");
        let decData = external_electron_default().safeStorage.decryptString(encData);
        return [null, decData];
    }
    else if (msg === "encryptable") {
        return [null, external_electron_default().safeStorage.isEncryptionAvailable()];
    }
    let err = new Errors_ParseError(null, "Main: Unknown handler type");
    return [err, null];
});
external_electron_default().ipcMain.on("control", (evt, msg, data) => {
    if (msg === "service-auth-error") {
        external_electron_default().dialog.showMessageBox(null, {
            type: "error",
            buttons: ["Exit"],
            title: "Pritunl - Service Error (4827)",
            message: "Failed to load service key. Restart " +
                "computer and verify background service is running",
        }).then(function () {
            external_electron_default().app.quit();
        });
    }
    else if (msg === "service-conn-error") {
        external_electron_default().dialog.showMessageBox(null, {
            type: "error",
            buttons: ["Exit"],
            title: "Pritunl - Service Error (2754)",
            message: "Unable to establish communication with " +
                "background service, try restarting computer",
        }).then(function () {
            external_electron_default().app.quit();
        });
    }
    else if (msg === "dev-tools") {
        if (main && main.window) {
            main.window.webContents.openDevTools({
                "mode": "undocked",
            });
        }
    }
    else if (msg === "reload") {
        if (main && main.window) {
            main.window.reload();
        }
    }
    else if (msg === "minimize") {
        if (main && main.window) {
            main.window.minimize();
        }
    }
    else if (msg === "close") {
        if (main && main.window) {
            main.window.close();
        }
    }
    else if (msg === "download-update") {
        openLink("https://client.pritunl.com/#install");
    }
    else if (msg === "open-link") {
        openLink(data);
    }
    else if (msg === "copy") {
        external_electron_default().clipboard.writeText(data);
    }
});
wakeup().then((awake) => {
    awaken = awake;
    if (ready) {
        init();
    }
});
class Main {
    showWindow() {
        this.window.show();
    }
    createWindow() {
        let frameless = false;
        let titleBarStyle;
        let framelessClient = false;
        let width = 430;
        let height = 550;
        let minWidth = 430;
        let minHeight = 520;
        if ((external_process_default()).platform === "win32" || main_Config.frameless ||
            (flatpak && main_Config.frameless !== false)) {
            frameless = true;
            framelessClient = true;
            if ((external_process_default()).platform === "win32") {
                frameless = false;
                titleBarStyle = "hidden";
            }
        }
        if ((external_process_default()).platform === "darwin") {
            frameless = false;
            titleBarStyle = "hiddenInset";
        }
        if (main_Config.window_width && main_Config.window_height) {
            width = main_Config.window_width;
            if (width < minWidth) {
                width = minWidth;
            }
            height = main_Config.window_height;
            if (height < minHeight) {
                height = minHeight;
            }
        }
        let zoomFactor = 1;
        if (zoomFactor !== 1) {
            width = Math.round(width * zoomFactor);
            height = Math.round(height * zoomFactor);
            minWidth = Math.round(minWidth * zoomFactor);
            minHeight = Math.round(minHeight * zoomFactor);
        }
        this.window = new (external_electron_default()).BrowserWindow({
            title: "Pritunl Client",
            icon: external_path_default().join(__dirname, "..", "logo.png"),
            titleBarStyle: titleBarStyle,
            frame: !frameless,
            transparent: ((external_process_default()).platform === "linux" && frameless &&
                (main_Config.transparent_window || (external_process_default()).env.XDG_SESSION_TYPE === "x11")),
            trafficLightPosition: {
                x: 14,
                y: 12,
            },
            fullscreen: false,
            show: false,
            width: width,
            height: height,
            minWidth: minWidth,
            minHeight: minHeight,
            backgroundColor: "#151719",
            webPreferences: {
                devTools: true,
                nodeIntegration: true,
                contextIsolation: false,
            }
        });
        this.window.setMenuBarVisibility(false);
        this.window.webContents.on("context-menu", (evt, params) => {
            if (params.isEditable) {
                external_electron_default().Menu.buildFromTemplate([
                    { role: "undo" },
                    { role: "redo" },
                    { role: "cut" },
                    { role: "copy" },
                    { role: "paste" },
                    { role: "selectAll" },
                ]).popup();
            }
        });
        setMainWindow(this.window);
        this.window.webContents.setUserAgent("pritunl");
        this.window.on("close", () => {
            try {
                windowSize = this.window.getSize();
            }
            catch { }
        });
        this.window.on("closed", async () => {
            main = null;
        });
        let shown = false;
        this.window.on("ready-to-show", () => {
            if (shown) {
                return;
            }
            shown = true;
            this.window.show();
            if (devTools) {
                this.window.webContents.openDevTools({
                    "mode": "undocked",
                });
            }
        });
        setTimeout(() => {
            if (shown) {
                return;
            }
            shown = true;
            this.window.show();
            if (devTools) {
                this.window.webContents.openDevTools({
                    "mode": "undocked",
                });
            }
        }, 800);
        let indexUrl = "file://" + external_path_default().join(__dirname, "..", "index.html");
        indexUrl += "?dev=" + (!production ? "true" : "false");
        indexUrl += "&flatpak=" + (flatpak ? "true" : "false");
        indexUrl += "&flatpakId=" + encodeURIComponent(flatpakId);
        indexUrl += "&flatpakRunDir=" + encodeURIComponent(flatpakRunDir);
        indexUrl += "&dataPath=" + encodeURIComponent(external_electron_default().app.getPath("userData"));
        indexUrl += "&frameless=" + (framelessClient ? "true" : "false");
        this.window.loadURL(indexUrl, {
            userAgent: "pritunl",
        });
        if ((external_electron_default()).app.dock) {
            external_electron_default().app.dock.show();
        }
    }
    run() {
        if (main) {
            main.showWindow();
            return;
        }
        this.createWindow();
        main = this;
    }
}
function initTray() {
    tray = new (external_electron_default()).Tray(getTrayIcon(false));
    tray.on("click", function () {
        let main = new Main();
        main.run();
    });
    tray.on("double-click", function () {
        let main = new Main();
        main.run();
    });
    let trayMenu = external_electron_default().Menu.buildFromTemplate([
        {
            label: "Open Pritunl Client",
            click: function () {
                let main = new Main();
                main.run();
            }
        },
        {
            label: "Exit",
            click: function () {
                external_electron_default().app.quit();
            }
        }
    ]);
    tray.setToolTip("Pritunl Client");
    tray.setContextMenu(trayMenu);
    sync().then((status) => {
        if (tray) {
            tray.setImage(getTrayIcon(status));
        }
    });
}
function initAppMenu() {
    let appMenu = external_electron_default().Menu.buildFromTemplate([
        {
            label: "Pritunl",
            submenu: [
                {
                    label: "Pritunl Client",
                },
                {
                    label: "Close",
                    accelerator: "CmdOrCtrl+W",
                    role: "close",
                },
                {
                    label: "Exit",
                    accelerator: "Cmd+Q",
                    click: function () {
                        external_electron_default().app.quit();
                    },
                },
            ],
        },
        {
            label: "Edit",
            submenu: [
                {
                    label: "Undo",
                    accelerator: "CmdOrCtrl+Z",
                    role: "undo",
                },
                {
                    label: "Redo",
                    accelerator: "Shift+CmdOrCtrl+Z",
                    role: "redo",
                },
                {
                    type: "separator",
                },
                {
                    label: "Cut",
                    accelerator: "CmdOrCtrl+X",
                    role: "cut",
                },
                {
                    label: "Copy",
                    accelerator: "CmdOrCtrl+C",
                    role: "copy",
                },
                {
                    label: "Paste",
                    accelerator: "CmdOrCtrl+V",
                    role: "paste",
                },
                {
                    label: "Select All",
                    accelerator: "CmdOrCtrl+A",
                    role: "selectall",
                },
            ],
        }
    ]);
    external_electron_default().Menu.setApplicationMenu(appMenu);
}
function init() {
    if (awaken === undefined) {
        return;
    }
    else if (awaken) {
        external_electron_default().app.quit();
        return;
    }
    main_Config.load().then(() => {
        ensure().catch((err) => {
            error(err);
        }).then(() => {
            connect().then(() => {
                if (external_process_default().argv.indexOf("--no-main") !== -1) {
                    if (main_Config.disable_tray_icon) {
                        external_electron_default().app.quit();
                        return;
                    }
                }
                else {
                    let main = new Main();
                    main.run();
                }
                initAppMenu();
                if (!main_Config.disable_tray_icon) {
                    initTray();
                }
                checkUpgrade().catch((err) => {
                    error(err);
                });
                subscribe((event) => {
                    if (event.type === "connected") {
                        if (tray) {
                            tray.setImage(getTrayIcon(true));
                        }
                    }
                    else if (event.type === "disconnected") {
                        if (tray) {
                            tray.setImage(getTrayIcon(false));
                        }
                    }
                    else if (event.type === "wakeup") {
                        send("awake");
                        let main = new Main();
                        main.run();
                    }
                    else if (event.type === "shutdown") {
                        if (external_process_default().argv.indexOf("--no-shutdown") === -1) {
                            external_electron_default().app.quit();
                        }
                    }
                    else if (event.type === "sso_auth") {
                        if (event.data.open !== false) {
                            openLink(event.data.url);
                        }
                    }
                    else if (event.type === "tpm_open" ||
                        event.type === "tpm_sign") {
                        handle(event.type, event.data);
                    }
                    else if (event.type === "profile_sync") {
                        ProfileSync_handle(event.data.id, event.data.data);
                    }
                });
            });
        });
    });
}
function getTrayIcon(state) {
    let connTray = "";
    let disconnTray = "";
    if ((external_process_default()).platform === "darwin") {
        connTray = external_path_default().join(__dirname, "..", "img", "tray_connected_osxTemplate.png");
        disconnTray = external_path_default().join(__dirname, "..", "img", "tray_disconnected_osxTemplate.png");
    }
    else if ((external_process_default()).platform === "win32") {
        if ((external_electron_default()).nativeTheme.shouldUseDarkColors) {
            connTray = external_path_default().join(__dirname, "..", "img", "tray_connected_win_light.png");
            disconnTray = external_path_default().join(__dirname, "..", "img", "tray_disconnected_win_light.png");
        }
        else {
            connTray = external_path_default().join(__dirname, "..", "img", "tray_connected_win_dark.png");
            disconnTray = external_path_default().join(__dirname, "..", "img", "tray_disconnected_win_dark.png");
        }
    }
    else if ((external_process_default()).platform === "linux") {
        connTray = external_path_default().join(__dirname, "..", "img", "tray_connected_linux_light.png");
        disconnTray = external_path_default().join(__dirname, "..", "img", "tray_disconnected_linux_light.png");
    }
    else {
        connTray = external_path_default().join(__dirname, "..", "img", "tray_connected.png");
        disconnTray = external_path_default().join(__dirname, "..", "img", "tray_disconnected.png");
    }
    if (state) {
        return connTray;
    }
    else {
        return disconnTray;
    }
}
external_electron_default().app.on("window-all-closed", () => {
    try {
        main_Config.load().then(async () => {
            if (windowSize && windowSize.length == 2) {
                main_Config.window_width = windowSize[0];
                main_Config.window_height = windowSize[1];
                await main_Config.save({
                    window_width: main_Config.window_width,
                    window_height: main_Config.window_height,
                });
            }
            if (main_Config.disable_tray_icon || !tray) {
                external_electron_default().app.quit();
            }
            else {
                if ((external_electron_default()).app.dock) {
                    external_electron_default().app.dock.hide();
                }
            }
        });
    }
    catch (error) {
        throw error;
    }
});
external_electron_default().app.on("open-file", () => {
    try {
        let main = new Main();
        main.run();
    }
    catch (error) {
        throw error;
    }
});
external_electron_default().app.on("open-url", () => {
    try {
        let main = new Main();
        main.run();
    }
    catch (error) {
        throw error;
    }
});
external_electron_default().app.on("activate", () => {
    try {
        let main = new Main();
        main.run();
    }
    catch (error) {
        throw error;
    }
});
external_electron_default().app.on("quit", () => {
    cleanup();
    try {
        external_electron_default().app.quit();
    }
    catch (error) {
        throw error;
    }
});
external_electron_default().app.on("ready", () => {
    let profilesPth = external_path_default().join(external_electron_default().app.getPath("userData"), "profiles");
    external_fs_default().exists(profilesPth, function (exists) {
        if (!exists) {
            external_fs_default().mkdir(profilesPth, function () { });
        }
    });
    let zerosPth = external_path_default().join(external_electron_default().app.getPath("userData"), "zero");
    external_fs_default().exists(zerosPth, function (exists) {
        if (!exists) {
            external_fs_default().mkdir(zerosPth, function () { });
        }
    });
    try {
        if (readyError) {
            external_electron_default().dialog.showMessageBox(null, {
                type: "error",
                buttons: ["Exit"],
                title: "Pritunl Client - Process Error",
                message: "Error occured in main process:\n\n" + readyError,
            }).then(function () {
                external_electron_default().app.quit();
            });
            return;
        }
        ready = true;
        init();
    }
    catch (error) {
        throw error;
    }
});

/******/ })()
;
//# sourceMappingURL=main.js.map
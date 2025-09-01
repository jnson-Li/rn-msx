class Pubsub {
  constructor() {
    this._events = new Map();
  }

  on(event, fn) {

    if (typeof event !== 'string' || typeof fn !== 'function') {
      throw new Error('Event must be a string and fn must be a function');
    }

    if (this._events.has(event)) {
      this._events.get(event).push(fn);
    } else {
      this._events.set(event, [fn]);
    }
    return this; // 支持链式调用
  }

  emit(event, ...args) {
    if (typeof event !== 'string') {
      throw new Error('Event must be a string');
    }

    if (this._events.has(event)) {
      // 创建副本避免在迭代过程中修改数组的问题
      const listeners = [...this._events.get(event)];
      listeners.forEach((fn) => {
        try {
          fn(...args);
        } catch (error) {
          console.error(`Error in event listener for '${event}':`, error);
        }
      });
    }
    return this;
  }

  off(event, fn) {
    if (typeof event !== 'string') {
      throw new Error('Event must be a string');
    }

    if (this._events.has(event)) {
      const listeners = this._events.get(event);
      const index = listeners.indexOf(fn);

      if (index !== -1) {
        listeners.splice(index, 1);

        // 如果没有监听器了，删除这个事件
        if (listeners.length === 0) {
          this._events.delete(event);
        }
      }
    }
    return this;
  }

  // 获取所有事件名称
  eventNames() {
    return Array.from(this._events.keys());
  }

  // 移除所有监听器
  removeAllListeners(event) {
    if (event) {
      this._events.delete(event);
    } else {
      this._events.clear();
    }
    return this;
  }

  get events() {
    return this._events;
  }

  get size() {
    return this._events.size;
  }
}
const pubsub = new Pubsub();

export default pubsub
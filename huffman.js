class MinHeap {
    constructor() {
        this.heap = [];
    }

    insert(node) {
        this.heap.push(node);
        this.bubbleUp();
    }

    extractMin() {
        if (this.heap.length === 1) return this.heap.pop();
        const min = this.heap[0];
        this.heap[0] = this.heap.pop();
        this.sinkDown(0);
        return min;
    }

    bubbleUp() {
        let index = this.heap.length - 1;
        while (index > 0) {
            let parentIndex = Math.floor((index - 1) / 2);
            if (this.heap[index].freq >= this.heap[parentIndex].freq) break;
            [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
            index = parentIndex;
        }
    }

    sinkDown(index) {
        let left = 2 * index + 1;
        let right = 2 * index + 2;
        let smallest = index;
        let length = this.heap.length;

        if (left < length && this.heap[left].freq < this.heap[smallest].freq) smallest = left;
        if (right < length && this.heap[right].freq < this.heap[smallest].freq) smallest = right;

        if (smallest !== index) {
            [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
            this.sinkDown(smallest);
        }
    }

    size() {
        return this.heap.length;
    }
}

class HuffmanNode {
    constructor(char, freq, left = null, right = null) {
        this.char = char;
        this.freq = freq;
        this.left = left;
        this.right = right;
    }
}

class HuffmanCompressor {
    constructor() {
        this.codes = {};
        this.reverseCodes = {};
    }

    buildFrequencyMap(text) {
        const map = new Map();
        for (let char of text) {
            map.set(char, (map.get(char) || 0) + 1);
        }
        return map;
    }

    buildTree(freqMap) {
        const heap = new MinHeap();
        for (let [char, freq] of freqMap) {
            heap.insert(new HuffmanNode(char, freq));
        }

        if (heap.size() === 1) {
            const onlyNode = heap.extractMin();
            heap.insert(new HuffmanNode(null, onlyNode.freq, onlyNode, null));
        }

        while (heap.size() > 1) {
            const left = heap.extractMin();
            const right = heap.extractMin();
            const parent = new HuffmanNode(null, left.freq + right.freq, left, right);
            heap.insert(parent);
        }

        return heap.extractMin();
    }

    buildCodes(node, currentCode = "") {
        if (!node) return;
        if (node.char !== null) {
            this.codes[node.char] = currentCode || "0";
            this.reverseCodes[currentCode || "0"] = node.char;
            return;
        }
        this.buildCodes(node.left, currentCode + "0");
        this.buildCodes(node.right, currentCode + "1");
    }

    compress(text) {
        if (!text) return { bitstream: "", codes: {}, originalSize: 0, compressedSize: 0, ratio: 0 };
        
        this.codes = {};
        this.reverseCodes = {};
        const freqMap = this.buildFrequencyMap(text);
        const root = this.buildTree(freqMap);
        this.buildCodes(root);

        let bitstream = "";
        for (let char of text) {
            bitstream += this.codes[char];
        }

        const originalSize = text.length * 8; // 8 bits per char
        const compressedSize = bitstream.length; // 1 bit per char in bitstream
        const ratio = originalSize > 0 ? (originalSize / compressedSize).toFixed(2) : 0;

        return {
            bitstream,
            codes: this.codes,
            originalSize,
            compressedSize,
            ratio
        };
    }

    decompress(bitstream, codes) {
        if (!bitstream || !codes) return "";
        
        this.reverseCodes = {};
        for (let char in codes) {
            this.reverseCodes[codes[char]] = char;
        }

        let decompressedText = "";
        let currentBits = "";

        for (let bit of bitstream) {
            currentBits += bit;
            if (this.reverseCodes[currentBits]) {
                decompressedText += this.reverseCodes[currentBits];
                currentBits = "";
            }
        }
        
        return decompressedText;
    }
}

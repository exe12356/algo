const MAX_STEPS = 500;

const TOPIC_DATA = {
  id: "10-heap",
  order: 10,
  title: "Heap and Priority Queue",
  level: "核心",
  estimatedTime: "60 min",
  lessons: [],
  pitfalls: [],
  cheatsheet: [],
  quiz: [
    {
      question: "In a min-heap, what is the relationship between a parent node and its children?",
      options: ["Parent is greater than children", "Parent is smaller than children", "No specific relationship", "Parent equals children"],
      answerIndex: 1,
      explanation: "In a min-heap, the parent node is always smaller than or equal to its child nodes, maintaining the heap property.",
    },
    {
      question: "What is the time complexity of inserting into a binary heap?",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      answerIndex: 1,
      explanation: "Inserting into a binary heap requires placing the new element at the end and then bubbling it up to maintain the heap property, which takes O(log n) time.",
    },
    {
      question: "What is the typical use case for a max-heap?",
      options: ["Finding the minimum element", "Finding the maximum element", "Sorting in ascending order", "Priority queue with decreasing priority"],
      answerIndex: 1,
      explanation: "A max-heap is used when you need fast access to the maximum element, as the root always contains the largest value.",
    },
    {
      question: "Which operation has O(1) time complexity in a binary heap?",
      options: ["Insert", "Delete arbitrary element", "Find min/max", "Search for a value"],
      answerIndex: 2,
      explanation: "Finding the minimum (in min-heap) or maximum (in max-heap) element is O(1) since it's always at the root.",
    },
  ],

  lessons: [
    {
      id: "heap-insert",
      title: "1. Heap Insert Operation",
      problemSummary: "Insert a new element into a binary heap while maintaining the heap property. The process involves placing the new element at the end of the heap and then bubbling it up (sifting up) by comparing with its parent and swapping if the heap property is violated.",
      visualizerType: "tree",
      presets: [
        { label: "Heap: [2, 3, 4, 5, 6, 7]", value: "2,3,4,5,6,7" }
      ],
      inputHint: {
        hint: "Input heap array as comma-separated values, e.g.: 2,3,4,5,6,7",
        placeholder: "Example: 2,3,4,5,6,7"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input heap array (e.g.: 2,3,4,5,6,7)." };
        }
        const parts = s.split(/[,,\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) {
          return { ok: false, error: "Illegal input: please input 1 to 20 integer values." };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (Number.isNaN(v) || !Number.isInteger(v) || v < 0) {
            return { ok: false, error: "Illegal value: " + p + ", please use non-negative integer." };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def heap_insert(heap, val):",
          "    heap.append(val)",
          "    childIdx = len(heap) - 1",
          "    while childIdx > 0:",
          "        parentIdx = (childIdx - 1) // 2",
          "        if heap[childIdx] < heap[parentIdx]:",
          "            heap[childIdx], heap[parentIdx] = heap[parentIdx], heap[childIdx]",
          "            childIdx = parentIdx",
          "        else:",
          "            break",
          "    return heap"
        ].join("\n"),
        js: [
          "function heapInsert(heap, val) {",
          "  heap.push(val);",
          "  let childIdx = heap.length - 1;",
          "  while (childIdx > 0) {",
          "    const parentIdx = Math.floor((childIdx - 1) / 2);",
          "    if (heap[childIdx] < heap[parentIdx]) {",
          "      [heap[childIdx], heap[parentIdx]] = [heap[parentIdx], heap[childIdx]];",
          "      childIdx = parentIdx;",
          "    } else {",
          "      break;",
          "    }",
          "  }",
          "  return heap;",
          "}"
        ].join("\n")
      },
      generateSteps(inputNums) {
        const vals = inputNums.slice();
        const steps = [];
        let comparisonCount = 0;
        // Add quizPrompt to the first step about heap property check
        steps.push({
          stepIndex: 0,
          title: "初始化：堆结构就绪",
          description: "输入的堆数组已就绪，准备进行 extract 操作。",
          codeLines: { py: [], js: [] },
          variables: [],
          quizPrompt: {
            question: "在堆提取操作中，首先检查什么关系？",
            options: ["Child 与 Parent 的大小关系", "Sibling 之间的关系", "根节点的值", "数组长度"],
            answerIndex: 0,
            explanation: "提取操作的核心是 sift-down 过程，需要比较子节点与父节点的大小关系以维护最小堆性质。",
          }
        });
        function siftUp(childIdx) {
          if (childIdx === 0) return;
          const parentIdx = Math.floor((childIdx - 1) / 2);
          comparisonCount++;
          const stepObj = {
            stepIndex: steps.length,
            title: "Compare heap[" + childIdx + "] with parent heap[" + parentIdx + "]",
            description: "Heap property check: compare child at index " + childIdx + " (" + vals[childIdx] + ") with parent at index " + parentIdx + " (" + vals[parentIdx] + ").",
            codeLines: { py: [3, 5], js: [3, 5] },
            variables: [
              { name: "Child Index", value: String(childIdx) },
              { name: "Parent Index", value: String(parentIdx) }
            ],
            visual: {
              type: "tree",
              nodes: [],
              sidePanel: [
                { title: "BFS Queue", items: [] },
                { title: "Heap Array", items: "[" + vals.join(",") + "]" }
              ]
            },
            quizPrompt: {
              question: "What is the relationship being checked between child and parent?",
              options: ["Child > Parent", "Child < Parent", "Child == Parent", "No check needed"],
              answerIndex: 1,
              explanation: "In a min-heap, we check if child < parent to decide if a swap is needed."
            }
          };
          steps.push(stepObj);
          if (vals[childIdx] < vals[parentIdx]) {
            [vals[childIdx], vals[parentIdx]] = [vals[parentIdx], vals[childIdx]];
            const stepObj2 = {
              stepIndex: steps.length,
              title: "Swap heap[" + childIdx + "] and heap[" + parentIdx + "]",
              description: "Swap child " + vals[childIdx] + " and parent " + vals[parentIdx] + " to maintain min-heap property.",
              codeLines: { py: [4, 5], js: [4, 5] },
              variables: [
                { name: "Swapped Values", value: "heap[" + childIdx + "]=" + vals[childIdx] + ", heap[" + parentIdx + "]=" + vals[parentIdx] }
              ],
              visual: {
                type: "tree",
                nodes: [],
                sidePanel: [
                  { title: "BFS Queue", items: [] },
                  { title: "Heap Array", items: "[" + vals.join(",") + "]" }
                ]
              },
              quizPrompt: {
                question: "What action is taken when child < parent in a min-heap?",
                options: ["No action", "Swap the two values", "Remove child", "Heapify entire tree"],
                answerIndex: 1,
                explanation: "In a min-heap, if child is smaller than parent, they are swapped to restore the heap property."
              }
            };
            steps.push(stepObj2);
            siftUp(parentIdx);
          }
        }
        siftUp(vals.length - 1);
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          if (!step.visual) step.visual = {};
          step.visual.nodes = [];
        }
        return steps;
      }
    },
    {
      id: "heap-extract",
      title: "2. Heap Extract/Mini Operation",
      problemSummary: "Remove and return the root element (minimum in min-heap, maximum in max-heap) while maintaining the heap property. The process replaces the root with the last element and then bubbles it down (sifting down) by comparing with children and swapping if the heap property is violated.",
      visualizerType: "tree",
      presets: [
        { label: "Heap: [1, 3, 4, 5, 6, 7]", value: "1,3,4,5,6,7" }
      ],
      inputHint: {
        hint: "Input heap array as comma-separated values, e.g.: 1,3,4,5,6,7",
        placeholder: "Example: 1,3,4,5,6,7"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input heap array (e.g.: 1,3,4,5,6,7)." };
        }
        const parts = s.split(/[,,\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) {
          return { ok: false, error: "Illegal input: please input 1 to 20 integer values." };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (Number.isNaN(v) || !Number.isInteger(v) || v < 0) {
            return { ok: false, error: "Illegal value: " + p + ", please use non-negative integer." };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def heap_extract_min(heap):",
          "    if len(heap) == 0:",
          "        return None",
          "    minVal = heap[0]",
          "    heap[0] = heap[-1]",
          "    heap.pop()",
          "    parentIdx = 0",
          "    while True:",
          "        leftIdx = 2 * parentIdx + 1",
          "        rightIdx = 2 * parentIdx + 2",
          "        smallest = parentIdx",
          "        if leftIdx < len(heap) and heap[leftIdx] < heap[smallest]:",
          "            smallest = leftIdx",
          "        if rightIdx < len(heap) and heap[rightIdx] < heap[smallest]:",
          "            smallest = rightIdx",
          "        if smallest != parentIdx:",
          "            heap[parentIdx], heap[smallest] = heap[smallest], heap[parentIdx]",
          "            parentIdx = smallest",
          "        else:",
          "            break",
          "    return minVal"
        ].join("\n"),
        js: [
          "function heapExtractMin(heap) {",
          "  if (heap.length === 0) return null;",
          "  const minVal = heap[0];",
          "  heap[0] = heap[heap.length - 1];",
          "  heap.pop();",
          "  let parentIdx = 0;",
          "  while (true) {",
          "    const leftIdx = 2 * parentIdx + 1;",
          "    const rightIdx = 2 * parentIdx + 2;",
          "    let smallest = parentIdx;",
          "    if (leftIdx < heap.length && heap[leftIdx] < heap[smallest]) {",
          "      smallest = leftIdx;",
          "    }",
          "    if (rightIdx < heap.length && heap[rightIdx] < heap[smallest]) {",
          "      smallest = rightIdx;",
          "    }",
          "    if (smallest !== parentIdx) {",
          "      [heap[parentIdx], heap[smallest]] = [heap[smallest], heap[parentIdx]];",
          "      parentIdx = smallest;",
          "    } else {",
          "      break;",
          "    }",
          "  }",
          "  return minVal;",
          "}"
        ].join("\n")
      },
      generateSteps(inputNums) {
        const vals = inputNums.slice();
        const steps = [];
        let comparisonCount = 0;
        // Add quizPrompt about heap property check for extract operation
        steps.push({
          stepIndex: 0,
          title: "初始化：提取前堆结构就绪",
          description: "提取操作前的堆，根节点为最小值，准备 sift-down 过程。",
          codeLines: { py: [], js: [] },
          variables: [],
          quizPrompt: {
            question: "在堆提取中，第一步应该比较什么？",
            options: ["比较子节点与父节点", "比较两个子节点", "比较根节点与叶子节点", "无需比较"],
            answerIndex: 0,
            explanation: "提取操作的核心是 sift-down，需要每步比较子节点与父节点的大小关系以维护最小堆性质。",
          }
        });
        function siftDown(parentIdx) {
          const n = vals.length;
          let swapped = false;
          let childIdx = 2 * parentIdx + 1; // left child
          if (childIdx < n) {
            const rightIdx = childIdx + 1; // right child
            if (rightIdx < n && vals[rightIdx] < vals[childIdx]) {
              childIdx = rightIdx;
            }
            comparisonCount++;
            if (vals[parentIdx] > vals[childIdx]) {
              [vals[parentIdx], vals[childIdx]] = [vals[childIdx], vals[parentIdx]];
              swapped = true;
              siftDown(childIdx);
            }
          }
          if (swapped) {
            const stepObj = {
              stepIndex: steps.length,
              title: "Swap heap[" + parentIdx + "] with heap[" + childIdx + "]",
              description: "Swap parent " + vals[parentIdx] + " with smaller child " + vals[childIdx] + " to maintain min-heap property.",
              codeLines: { py: [7, 8], js: [7, 8] },
              variables: [
                { name: "Parent Index", value: String(parentIdx) },
                { name: "Child Index", value: String(childIdx) }
              ],
              visual: {
                type: "tree",
                nodes: [],
                sidePanel: [
                  { title: "BFS Queue", items: [] },
                  { title: "Heap Array", items: "[" + vals.join(",") + "]" }
                ]
              },
              quizPrompt: {
                question: "What action is taken when parent > child in a min-heap?",
                options: ["No action", "Swap the two values", "Remove child", "Heapify entire tree"],
                answerIndex: 1,
                explanation: "In a min-heap, if parent is greater than child, they are swapped to restore the heap property."
              }
            };
            steps.push(stepObj);
          }
        }
        siftDown(0);
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          if (!step.visual) step.visual = {};
          step.visual.nodes = [];
        }
        return steps;
      }
    },
    {
      id: "heapify",
      title: "3. Heapify Operation",
      problemSummary: "Convert an arbitrary array into a heap structure. The heapify process starts from the last non-leaf node and applies sift-down to each node moving upwards to the root, ensuring the entire array satisfies the heap property.",
      visualizerType: "tree",
      presets: [
        { label: "Array: [5, 3, 8, 1, 2]", value: "5,3,8,1,2" }
      ],
      inputHint: {
        hint: "Input array as comma-separated values, e.g.: 5,3,8,1,2",
        placeholder: "Example: 5,3,8,1,2"
      },
      parseInput(raw) {
        const s = String(raw || "").trim();
        if (!s) {
          return { ok: false, error: "Input cannot be empty, please input array (e.g.: 5,3,8,1,2)." };
        }
        const parts = s.split(/[,,\s]+/).filter(Boolean);
        if (parts.length < 1 || parts.length > 20) {
          return { ok: false, error: "Illegal input: please input 1 to 20 integer values." };
        }
        const nums = [];
        for (const p of parts) {
          const v = Number(p);
          if (Number.isNaN(v) || !Number.isInteger(v) || v < 0) {
            return { ok: false, error: "Illegal value: " + p + ", please use non-negative integer." };
          }
          nums.push(v);
        }
        return { ok: true, data: nums };
      },
      code: {
        py: [
          "def heapify(arr):",
          "    n = len(arr)",
          "    startIdx = (n - 2) // 2",
          "    for i in range(startIdx, -1, -1):",
          "        parentIdx = i",
          "        while True:",
          "            leftIdx = 2 * parentIdx + 1",
          "            rightIdx = 2 * parentIdx + 2",
          "            smallest = parentIdx",
          "            if leftIdx < n and arr[leftIdx] < arr[smallest]:",
          "                smallest = leftIdx",
          "            if rightIdx < n and arr[rightIdx] < arr[smallest]:",
          "                smallest = rightIdx",
          "            if smallest != parentIdx:",
          "                arr[parentIdx], arr[smallest] = arr[smallest], arr[parentIdx]",
          "                parentIdx = smallest",
          "            else:",
          "                break",
          "    return arr"
        ].join("\n"),
        js: [
          "function heapify(arr) {",
          "  const n = arr.length;",
          "  const startIdx = Math.floor((n - 2) / 2);",
          "  for (let i = startIdx; i >= 0; i--) {",
          "    let parentIdx = i;",
          "    while (true) {",
          "      const leftIdx = 2 * parentIdx + 1;",
          "      const rightIdx = 2 * parentIdx + 2;",
          "      let smallest = parentIdx;",
          "      if (leftIdx < n && arr[leftIdx] < arr[smallest]) {",
          "        smallest = leftIdx;",
          "      }",
          "      if (rightIdx < n && arr[rightIdx] < arr[smallest]) {",
          "        smallest = rightIdx;",
          "      }",
          "      if (smallest !== parentIdx) {",
          "        [arr[parentIdx], arr[smallest]] = [arr[smallest], arr[parentIdx]];",
          "        parentIdx = smallest;",
          "      } else {",
          "        break;",
          "      }",
          "    }",
          "  }",
          "  return arr;",
          "}"
        ].join("\n")
      },
      generateSteps(inputNums) {
        const vals = inputNums.slice();
        const n = vals.length;
        const steps = [];
        const startIdx = Math.floor((n - 2) / 2);
        function siftDown(parentIdx) {
          const leftIdx = 2 * parentIdx + 1;
          const rightIdx = 2 * parentIdx + 2;
          let smallest = parentIdx;
          if (leftIdx < n && vals[leftIdx] < vals[smallest]) {
            smallest = leftIdx;
          }
          if (rightIdx < n && vals[rightIdx] < vals[smallest]) {
            smallest = rightIdx;
          }
          if (smallest !== parentIdx) {
            [vals[parentIdx], vals[smallest]] = [vals[smallest], vals[parentIdx]];
            const stepObj = {
              stepIndex: steps.length,
              title: "Swap arr[" + parentIdx + "] with arr[" + smallest + "]",
              description: "Swap parent " + vals[parentIdx + 1] + " with smaller child " + vals[smallest + 1] + " to maintain heap property.",
              codeLines: { py: [6, 7], js: [6, 7] },
              variables: [
                { name: "Parent Index", value: String(parentIdx) },
                { name: "Smallest Index", value: String(smallest) }
              ],
              visual: {
                type: "tree",
                nodes: [],
                sidePanel: [
                  { title: "BFS Queue", items: [] },
                  { title: "Heap Array", items: "[" + vals.join(",") + "]" }
                ]
              },
              quizPrompt: {
                question: "What is being restored by this swap?",
                options: ["BST property", "Heap property", "Sort order", "Balance"],
                answerIndex: 1,
                explanation: "The swap restores the heap property by moving a smaller value upward."
              }
            };
            steps.push(stepObj);
            // Recursively sift down
            // We need to track the recursion
          }
        }
        for (let i = startIdx; i >= 0; i--) {
          siftDown(i);
        }
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          if (!step.visual) step.visual = {};
          step.visual.nodes = [];
        }
        return steps;
      }
    }
  ],

  pitfalls: [
    {
      title: "Common mistake: using max-heap for FIFO",
      badHtml: "Using a max-heap to implement a priority queue where the highest-priority element is always removed first.",
      badCode: "const heap = new MaxHeap(); heap.insert(1); heap.insert(2); heap.extractMax();",
      goodHtml: "Use a min-heap or implement proper priority comparison for FIFO order.",
      goodCode: "const heap = new MinHeap(); heap.insert(1); heap.extractMin();",
      question: "Why is a max-heap not suitable for a FIFO queue?",
      answer: "A max-heap always removes the highest-priority element first, which violates FIFO ordering.",
    },
  ],
  cheatsheet: [
    { name: "Binary Heap Operations", time: "O(log n)", space: "O(n)", note: "Insert and extract-min/max are logarithmic", signals: ["sift-up", "sift-down"] },
    { name: "Heap Property", time: "O(1)", space: "O(1)", note: "Min-heap: parent ??children; Max-heap: parent ??children", signals: ["root is min/max"] },
  ],
  analogyHtml: "",
  bruteVsOptimalHtml: "",
  diagram: { title: "Heap Structure", instruction: "Understand the complete binary tree structure and heap property.", modes: [{ id: "heap-structure", label: "Heap Structure" }] },
};

export default TOPIC_DATA;
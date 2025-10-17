import * as XLSX from "xlsx";

// =========================================================================
// ENHANCED SENTIMENT ANALYSIS WITH MULTIPLE MODELS
// =========================================================================

// Advanced lexicon with context and intensity
const enhancedLexicon = new Map([
    // Positive words with scores
    ['excellent', 4], ['amazing', 4], ['fantastic', 4], ['outstanding', 4], ['superb', 4],
    ['wonderful', 3], ['great', 3], ['good', 3], ['nice', 2], ['pleased', 3],
    ['happy', 3], ['satisfied', 3], ['love', 4], ['perfect', 4], ['brilliant', 4],
    ['awesome', 4], ['incredible', 4], ['marvelous', 4], ['exceptional', 4],
    ['delighted', 4], ['thrilled', 4], ['impressed', 3], ['recommend', 3],
    ['helpful', 2], ['friendly', 2], ['professional', 2], ['efficient', 2],
    ['fast', 2], ['quick', 2], ['smooth', 2], ['easy', 2], ['convenient', 2],
    
    // Negative words with scores
    ['terrible', -4], ['awful', -4], ['horrible', -4], ['disgusting', -4], ['hate', -4],
    ['worst', -4], ['pathetic', -4], ['useless', -4], ['worthless', -4],
    ['bad', -3], ['poor', -3], ['disappointing', -3], ['frustrated', -3],
    ['angry', -3], ['annoyed', -3], ['upset', -3], ['dissatisfied', -3],
    ['problem', -2], ['issue', -2], ['bug', -2], ['error', -2], ['fail', -3],
    ['broken', -3], ['slow', -2], ['difficult', -2], ['confusing', -2],
    ['expensive', -2], ['cheap', -2], ['rude', -3], ['unprofessional', -3],
    
    // Neutral and context words
    ['okay', 0], ['fine', 0], ['average', 0], ['normal', 0], ['standard', 0],
    ['typical', 0], ['usual', 0], ['regular', 0], ['common', 0]
]);

// Emotion and intensity modifiers
const intensifiers = new Map([
    ['very', 1.5], ['extremely', 2.0], ['incredibly', 2.0], ['absolutely', 1.8],
    ['really', 1.3], ['quite', 1.2], ['rather', 1.1], ['pretty', 1.2],
    ['totally', 1.8], ['completely', 1.9], ['utterly', 2.0], ['highly', 1.4],
    ['super', 1.6], ['mega', 1.8], ['ultra', 1.9]
]);

const negationWords = new Set([
    'not', 'no', 'never', 'nothing', 'nowhere', 'nobody', 'none', 'neither',
    'nor', 'cannot', 'cant', 'couldnt', 'shouldnt', 'wouldnt', 'dont', 'doesnt',
    'didnt', 'isnt', 'arent', 'wasnt', 'werent', 'hasnt', 'havent', 'hadnt'
]);

// =========================================================================
// UTILITY FUNCTIONS
// =========================================================================

// Seeded random number generator for consistent sample data
class SeededRandom {
    constructor(seed = 1337) {
        this.seed = seed;
    }
    
    next() {
        this.seed = (this.seed * 16807) % 2147483647;
        return this.seed / 2147483647;
    }
}

const rng = new SeededRandom();

// Text normalization with better Unicode support
function normalizeText(text = '') {
    return String(text || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s\-'.,!?]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

// Enhanced phrase extraction with stop words
function extractKeyPhrases(text) {
    const stopWords = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
        'with', 'by', 'this', 'that', 'these', 'others', 'i', 'you', 'he', 'she',
        'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his',
        'her', 'its', 'our', 'their', 'is', 'are', 'was', 'were', 'be', 'been',
        'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
        'could', 'should', 'may', 'might', 'must', 'can', 'so', 'very', 'just',
        'really', 'quite', 'rather', 'pretty', 'too', 'much', 'many', 'more',
        'most', 'some', 'any', 'all', 'each', 'every', 'both', 'either', 'neither'
    ]);

    const words = normalizeText(text)
        .split(/\s+/)
        .filter(word => 
            word.length > 2 && 
            !stopWords.has(word) && 
            !/^\d+$/.test(word)
        );

    const frequency = new Map();
    words.forEach(word => {
        frequency.set(word, (frequency.get(word) || 0) + 1);
    });

    return Array.from(frequency.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word]) => word);
}

// =========================================================================
// ENHANCED SENTIMENT ANALYSIS MODELS
// =========================================================================

// Rule-based model with context awareness
function analyzeWithRules(text) {
    const normalized = normalizeText(text);
    const words = normalized.split(/\s+/);
    let score = 0;
    let confidence = 0.5;

    // Process words with context
    for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const prevWord = i > 0 ? words[i - 1] : '';
        const nextWord = i < words.length - 1 ? words[i + 1] : '';

        if (enhancedLexicon.has(word)) {
            let wordScore = enhancedLexicon.get(word);
            
            // Apply intensifiers
            if (intensifiers.has(prevWord)) {
                wordScore *= intensifiers.get(prevWord);
                confidence += 0.1;
            }
            
            // Apply negation (look back 2-3 words)
            let negated = false;
            for (let j = Math.max(0, i - 3); j < i; j++) {
                if (negationWords.has(words[j])) {
                    negated = true;
                    break;
                }
            }
            
            if (negated) {
                wordScore *= -0.8;
                confidence += 0.15;
            }
            
            score += wordScore;
            confidence += 0.1;
        }
    }

    // Punctuation analysis
    const exclamationCount = (text.match(/!/g) || []).length;
    const questionCount = (text.match(/\?/g) || []).length;
    const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;

    // Adjust score based on punctuation and capitalization
    if (exclamationCount > 0) {
        score += Math.min(exclamationCount * 0.5, 2);
        confidence += 0.1;
    }
    
    if (capsRatio > 0.3 && text.length > 10) {
        score += score > 0 ? 1 : -1; // Amplify existing sentiment
        confidence += 0.1;
    }

    // Normalize confidence
    confidence = Math.min(confidence, 1.0);

    // Determine label
    let label = 'neutral';
    if (score > 1.5) label = 'positive';
    else if (score < -1.5) label = 'negative';

    // Convert score to -1 to 1 range
    const normalizedScore = Math.tanh(score / 3);

    return {
        label,
        score: Number(normalizedScore.toFixed(3)),
        confidence: Number(confidence.toFixed(3)),
        method: 'rule-based'
    };
}

// Zero-shot classification using semantic similarity
function analyzeWithZeroShot(text) {
    const prototypes = {
        positive: [
            'excellent service', 'amazing experience', 'love this product',
            'highly recommend', 'fantastic quality', 'wonderful support',
            'great value', 'perfect solution', 'outstanding results',
            'brilliant work', 'incredible team', 'superb performance'
        ],
        negative: [
            'terrible experience', 'awful service', 'hate this product',
            'worst purchase', 'horrible quality', 'disappointed customer',
            'poor support', 'waste of money', 'broken functionality',
            'useless features', 'unprofessional staff', 'complete failure'
        ],
        neutral: [
            'average product', 'standard service', 'normal experience',
            'typical quality', 'regular features', 'common issues',
            'basic functionality', 'ordinary results', 'usual process'
        ]
    };

    function calculateSimilarity(text1, text2) {
        const words1 = new Set(normalizeText(text1).split(/\s+/));
        const words2 = new Set(normalizeText(text2).split(/\s+/));
        
        const intersection = new Set([...words1].filter(x => words2.has(x)));
        const union = new Set([...words1, ...words2]);
        
        return intersection.size / union.size;
    }

    const scores = {};
    
    Object.keys(prototypes).forEach(sentiment => {
        const similarities = prototypes[sentiment].map(prototype => 
            calculateSimilarity(text, prototype)
        );
        scores[sentiment] = Math.max(...similarities);
    });

    // Find the highest scoring sentiment
    const maxSentiment = Object.keys(scores).reduce((a, b) => 
        scores[a] > scores[b] ? a : b
    );

    const maxScore = scores[maxSentiment];
    const confidence = maxScore;

    // Convert to -1 to 1 scale
    let normalizedScore = 0;
    if (maxSentiment === 'positive') {
        normalizedScore = maxScore;
    } else if (maxSentiment === 'negative') {
        normalizedScore = -maxScore;
    }

    return {
        label: maxSentiment,
        score: Number(normalizedScore.toFixed(3)),
        confidence: Number(confidence.toFixed(3)),
        method: 'zero-shot'
    };
}

// Enhanced model combining multiple approaches
function analyzeWithEnhancedModel(text) {
    const ruleResult = analyzeWithRules(text);
    const zeroShotResult = analyzeWithZeroShot(text);

    // Ensemble approach - weight the results
    const ruleWeight = 0.6;
    const zeroShotWeight = 0.4;

    const combinedScore = (ruleResult.score * ruleWeight) + 
                         (zeroShotResult.score * zeroShotWeight);
    const combinedConfidence = (ruleResult.confidence * ruleWeight) + 
                              (zeroShotResult.confidence * zeroShotWeight);

    // Determine final label based on combined score
    let label = 'neutral';
    if (combinedScore > 0.2) label = 'positive';
    else if (combinedScore < -0.2) label = 'negative';

    return {
        label,
        score: Number(combinedScore.toFixed(3)),
        confidence: Number(combinedConfidence.toFixed(3)),
        method: 'enhanced-ensemble'
    };
}

// =========================================================================
// APPLICATION STATE AND DOM ELEMENTS
// =========================================================================

// Application state
const appState = {
    records: [],
    filteredRecords: [],
    isProcessing: false,
    currentModel: 'enhanced',
    currentLanguage: 'auto',
    analytics: {
        positivity: [],
        negativity: [],
        averageScore: []
    }
};

// DOM element references
const elements = {
    fileInput: document.getElementById('file-input'),
    dropzone: document.getElementById('dropzone'),
    loadingOverlay: document.getElementById('loading-overlay'),
    tableBody: document.getElementById('results-table-body'),
    
    // Toolbar elements
    filterSentiment: document.getElementById('filter-sentiment'),
    searchInput: document.getElementById('search-input'),
    btnClear: document.getElementById('btn-clear'),
    btnSample: document.getElementById('btn-sample'),
    btnExport: document.getElementById('btn-export'),
    
    // Statistics
    statTotal: document.getElementById('stat-total'),
    statPositive: document.getElementById('stat-positive'),
    statNeutral: document.getElementById('stat-neutral'),
    statNegative: document.getElementById('stat-negative'),
    
    // KPIs
    kpiPositivity: document.getElementById('kpi-positivity'),
    kpiNegativity: document.getElementById('kpi-negativity'),
    kpiAverage: document.getElementById('kpi-average'),
    
    // Charts
    chartPositivity: document.getElementById('chart-positivity'),
    chartNegativity: document.getElementById('chart-negativity'),
    chartAverage: document.getElementById('chart-average'),
    
    // Other elements
    keywordsContainer: document.getElementById('keywords-container'),
    modelSelect: document.getElementById('model-select'),
    languageSelect: document.getElementById('language-select'),
    modelStatus: document.getElementById('model-status'),
    statusIndicator: document.getElementById('status-indicator'),
    statusText: document.getElementById('status-text'),
    progressFill: document.getElementById('progress-fill'),
    progressText: document.getElementById('progress-text'),
    announcements: document.getElementById('announcements')
};

// =========================================================================
// UTILITY FUNCTIONS
// =========================================================================

function updateProgress(fraction, text = '') {
    const percentage = Math.max(0, Math.min(100, fraction * 100));
    elements.progressFill.style.width = `${percentage}%`;
    elements.progressFill.parentElement.setAttribute('aria-valuenow', percentage);
    
    if (text) {
        elements.progressText.textContent = text;
    }
}

function showLoading(show = true) {
    elements.loadingOverlay.classList.toggle('active', show);
    appState.isProcessing = show;
    
    if (show) {
        elements.loadingOverlay.setAttribute('aria-hidden', 'false');
    } else {
        elements.loadingOverlay.setAttribute('aria-hidden', 'true');
    }
}

function announceToScreenReader(message) {
    elements.announcements.textContent = message;
    setTimeout(() => {
        elements.announcements.textContent = '';
    }, 1000);
}

function updateModelStatus(status, text) {
    elements.statusIndicator.className = `status-indicator ${status}`;
    elements.statusText.textContent = text;
}

// =========================================================================
// DATA PROCESSING FUNCTIONS
// =========================================================================

function analyzeText(text, model = 'enhanced') {
    switch (model) {
        case 'rule':
            return analyzeWithRules(text);
        case 'zero-shot':
            return analyzeWithZeroShot(text);
        case 'enhanced':
        default:
            return analyzeWithEnhancedModel(text);
    }
}

async function processDataset(rawData, model = 'enhanced') {
    showLoading(true);
    updateProgress(0, 'Initializing analysis...');
    updateModelStatus('loading', 'Processing');

    const records = [];
    const totalItems = rawData.length;
    const batchSize = 50; // Process in smaller batches for better UX

    try {
        for (let i = 0; i < totalItems; i += batchSize) {
            const batch = rawData.slice(i, Math.min(i + batchSize, totalItems));
            
            // Process batch
            for (let j = 0; j < batch.length; j++) {
                const row = batch[j];
                const text = row.text || row.review || row.comment || row.message || '';
                
                if (!text.trim()) continue;
                
                const analysis = analyzeText(text, model);
                const phrases = extractKeyPhrases(text);
                
                records.push({
                    id: row.id || row.ID || (i + j + 1),
                    date: row.date || row.Date || '',
                    channel: row.channel || row.Channel || row.source || '',
                    text: text.trim(),
                    sentiment: analysis.label,
                    score: analysis.score,
                    confidence: analysis.confidence,
                    method: analysis.method,
                    phrases: phrases
                });
            }
            
            const progress = Math.min((i + batch.length) / totalItems, 1);
            updateProgress(progress, `Processing ${i + batch.length} of ${totalItems}...`);
            
            // Yield control to browser
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        appState.records = records;
        updateAnalytics();
        applyFilters();
        updateProgress(1, 'Complete');
        updateModelStatus('', 'Ready');
        announceToScreenReader(`Analysis complete. Processed ${records.length} items.`);
        
        // Enable export button
        elements.btnExport.disabled = false;
        
    } catch (error) {
        console.error('Processing failed:', error);
        updateModelStatus('error', 'Error');
        announceToScreenReader('Analysis failed. Please try again.');
    } finally {
        showLoading(false);
        setTimeout(() => updateProgress(0, 'Ready'), 1000);
    }
}

function updateAnalytics() {
    const total = appState.records.length;
    if (total === 0) {
        // Reset all values
        elements.statTotal.textContent = '0';
        elements.statPositive.textContent = '0';
        elements.statNeutral.textContent = '0';
        elements.statNegative.textContent = '0';
        elements.kpiPositivity.textContent = '0%';
        elements.kpiNegativity.textContent = '0%';
        elements.kpiAverage.textContent = '0.00';
        updateKeywords([]);
        return;
    }

    const positive = appState.records.filter(r => r.sentiment === 'positive').length;
    const neutral = appState.records.filter(r => r.sentiment === 'neutral').length;
    const negative = appState.records.filter(r => r.sentiment === 'negative').length;
    const averageScore = appState.records.reduce((sum, r) => sum + r.score, 0) / total;

    // Update statistics
    elements.statTotal.textContent = total.toLocaleString();
    elements.statPositive.textContent = positive.toLocaleString();
    elements.statNeutral.textContent = neutral.toLocaleString();
    elements.statNegative.textContent = negative.toLocaleString();

    // Update KPIs
    const positivityRate = total > 0 ? (positive / total) * 100 : 0;
    const negativityRate = total > 0 ? (negative / total) * 100 : 0;

    elements.kpiPositivity.textContent = `${positivityRate.toFixed(1)}%`;
    elements.kpiNegativity.textContent = `${negativityRate.toFixed(1)}%`;
    elements.kpiAverage.textContent = averageScore.toFixed(2);

    // Update analytics history for charts
    appState.analytics.positivity.push(positivityRate / 100);
    appState.analytics.negativity.push(negativityRate / 100);
    appState.analytics.averageScore.push((averageScore + 1) / 2); // Normalize to 0-1

    // Keep only last 30 data points
    Object.keys(appState.analytics).forEach(key => {
        if (appState.analytics[key].length > 30) {
            appState.analytics[key] = appState.analytics[key].slice(-30);
        }
    });

    // Update charts
    updateSparklineChart(elements.chartPositivity, appState.analytics.positivity, '#22c55e');
    updateSparklineChart(elements.chartNegativity, appState.analytics.negativity, '#ef4444');
    updateSparklineChart(elements.chartAverage, appState.analytics.averageScore, '#3b82f6');

    // Update keywords
    updateKeywords(appState.records);
}

function updateSparklineChart(canvas, data, color) {
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    if (data.length < 2) return;

    const max = Math.max(...data, 0.1);
    const min = Math.min(...data, 0);
    const range = max - min || 0.1;

    // Draw line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    for (let i = 0; i < data.length; i++) {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((data[i] - min) / range) * height;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.stroke();

    // Add gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, color + '40');
    gradient.addColorStop(1, color + '00');

    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
}

function updateKeywords(records) {
    if (!Array.isArray(records) || records.length === 0) {
        elements.keywordsContainer.innerHTML = '<span class="tag keyword">No keywords yet</span>';
        return;
    }

    const keywordFreq = new Map();
    
    records.forEach(record => {
        if (record.phrases) {
            record.phrases.forEach(phrase => {
                keywordFreq.set(phrase, (keywordFreq.get(phrase) || 0) + 1);
            });
        }
    });

    const topKeywords = Array.from(keywordFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15);

    if (topKeywords.length === 0) {
        elements.keywordsContainer.innerHTML = '<span class="tag keyword">No keywords found</span>';
        return;
    }

    elements.keywordsContainer.innerHTML = topKeywords
        .map(([keyword, count]) => 
            `<span class="tag keyword" title="${count} occurrences">${keyword} <strong>×${count}</strong></span>`
        )
        .join('');
}

function applyFilters() {
    const sentimentFilter = elements.filterSentiment.value;
    const searchTerm = elements.searchInput.value.toLowerCase().trim();

    appState.filteredRecords = appState.records.filter(record => {
        const sentimentMatch = sentimentFilter === 'all' || record.sentiment === sentimentFilter;
        const searchMatch = !searchTerm || 
            record.text.toLowerCase().includes(searchTerm) ||
            record.phrases.some(phrase => phrase.toLowerCase().includes(searchTerm));
        
        return sentimentMatch && searchMatch;
    });

    renderTable(appState.filteredRecords);
}

function renderTable(records) {
    if (!records || records.length === 0) {
        elements.tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <div class="empty-state-title">No matching records</div>
                    <div class="empty-state-description">Try adjusting your filters or search terms</div>
                </td>
            </tr>
        `;
        return;
    }

    const tableHTML = records.map(record => `
        <tr>
            <td>${escapeHtml(String(record.id))}</td>
            <td>${escapeHtml(String(record.date))}</td>
            <td>${escapeHtml(String(record.channel))}</td>
            <td style="max-width: 400px; word-wrap: break-word;">${escapeHtml(record.text)}</td>
            <td>
                <span class="tag ${record.sentiment}" title="Confidence: ${(record.confidence * 100).toFixed(1)}%">
                    ${record.sentiment}
                </span>
            </td>
            <td>
                <span class="score" title="Range: -1 (negative) to +1 (positive)">
                    ${record.score.toFixed(2)}
                </span>
            </td>
            <td>
                ${record.phrases.map(phrase => 
                    `<span class="tag keyword">${escapeHtml(phrase)}</span>`
                ).join('')}
            </td>
        </tr>
    `).join('');

    elements.tableBody.innerHTML = tableHTML;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// =========================================================================
// FILE HANDLING
// =========================================================================

async function handleFile(file) {
    if (!file) return;

    try {
        updateModelStatus('loading', 'Loading file...');
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer);
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

        if (jsonData.length === 0) {
            throw new Error('No data found in file');
        }

        // Validate that we have text data
        const hasTextColumn = jsonData.some(row => 
            row.text || row.review || row.comment || row.message
        );

        if (!hasTextColumn) {
            throw new Error('No text columns found. Expected columns: text, review, comment, or message');
        }

        announceToScreenReader(`File loaded successfully. Found ${jsonData.length} rows.`);
        await processDataset(jsonData, appState.currentModel);

    } catch (error) {
        console.error('File processing error:', error);
        updateModelStatus('error', 'File error');
        announceToScreenReader(`Error processing file: ${error.message}`);
        alert(`Error processing file: ${error.message}`);
    }
}

function generateSampleData() {
    const channels = ['Email', 'Twitter', 'Facebook', 'App Store', 'Website', 'Phone', 'Chat'];
    const sampleTexts = {
        positive: [
            'Excellent customer service! The team was very helpful and resolved my issue quickly.',
            'Amazing product quality. I love how easy it is to use and the results are fantastic.',
            'Outstanding support team. They went above and beyond to help me.',
            'Perfect solution for my needs. Highly recommend to anyone looking for quality.',
            'Brilliant software! User-friendly interface and great performance.',
            'Superb experience from start to finish. Will definitely use again.',
            'Incredible value for money. Best purchase I\'ve made this year.',
            'Wonderful product that exceeded my expectations. Five stars!',
            'Great job on the recent update. Much improved functionality.',
            'Fantastic customer service representative who was patient and knowledgeable.'
        ],
        negative: [
            'Terrible experience. The product broke within a week of purchase.',
            'Awful customer service. Nobody responds to my emails or calls.',
            'Worst app I\'ve ever used. Constantly crashes and loses my data.',
            'Horrible quality for the price. Complete waste of money.',
            'Disappointing product that doesn\'t work as advertised.',
            'Poor design and confusing interface. Very frustrating to use.',
            'Useless features that don\'t add any value. Overpriced.',
            'Broken functionality and no support. Avoid at all costs.',
            'Slow performance and buggy software. Needs major improvements.',
            'Unprofessional staff and delayed responses. Very unsatisfied.'
        ],
        neutral: [
            'Product arrived on time and matches the description.',
            'Standard service, nothing special but gets the job done.',
            'Average quality for the price point. Works as expected.',
            'Typical experience with this type of product.',
            'Normal delivery time and packaging. Product is okay.',
            'Basic functionality works fine. No major complaints.',
            'Regular update with minor bug fixes and improvements.',
            'Standard customer service response within expected timeframe.',
            'Common features that work adequately for most use cases.',
            'Ordinary product that serves its purpose without issues.'
        ]
    };

    const sampleData = [];
    const today = new Date();

    // Generate 200 sample records
    for (let i = 0; i < 200; i++) {
        const rand = rng.next();
        let sentiment, texts;
        
        if (rand < 0.45) {
            sentiment = 'positive';
            texts = sampleTexts.positive;
        } else if (rand < 0.75) {
            sentiment = 'negative';
            texts = sampleTexts.negative;
        } else {
            sentiment = 'neutral';
            texts = sampleTexts.neutral;
        }

        const text = texts[Math.floor(rng.next() * texts.length)];
        const date = new Date(today.getTime() - Math.floor(rng.next() * 90) * 24 * 60 * 60 * 1000);
        const channel = channels[Math.floor(rng.next() * channels.length)];

        sampleData.push({
            id: `SAMPLE-${String(i + 1).padStart(3, '0')}`,
            date: date.toISOString().split('T')[0],
            channel: channel,
            text: text
        });
    }

    return sampleData;
}

// =========================================================================
// EXPORT FUNCTIONALITY
// =========================================================================

function exportResults() {
    if (appState.records.length === 0) {
        alert('No data to export. Please analyze some data first.');
        return;
    }

    try {
        const exportData = appState.records.map(record => ({
            ID: record.id,
            Date: record.date,
            Channel: record.channel,
            Text: record.text,
            Sentiment: record.sentiment,
            Score: record.score,
            Confidence: record.confidence,
            Method: record.method,
            Keywords: record.phrases.join(', ')
        }));

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Sentiment Analysis');

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const filename = `sentiment-analysis-${timestamp}.xlsx`;

        XLSX.writeFile(workbook, filename);
        announceToScreenReader(`Results exported to ${filename}`);

    } catch (error) {
        console.error('Export error:', error);
        alert('Failed to export results. Please try again.');
    }
}

// =========================================================================
// EVENT LISTENERS
// =========================================================================

// File input handling
elements.fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
        handleFile(file);
        e.target.value = ''; // Reset input
    }
});

// Drag and drop handling
['dragenter', 'dragover'].forEach(eventName => {
    elements.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        elements.dropzone.classList.add('drag-over');
    });
});

['dragleave', 'drop'].forEach(eventName => {
    elements.dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        elements.dropzone.classList.remove('drag-over');
    });
});

elements.dropzone.addEventListener('drop', (e) => {
    const files = e.dataTransfer?.files;
    if (files && files[0]) {
        handleFile(files[0]);
    }
});

elements.dropzone.addEventListener('click', () => {
    elements.fileInput.click();
});

elements.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        elements.fileInput.click();
    }
});

// Filter and search handling
elements.filterSentiment.addEventListener('change', applyFilters);
elements.searchInput.addEventListener('input', applyFilters);

// Button handlers
elements.btnClear.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all data?')) {
        appState.records = [];
        appState.filteredRecords = [];
        appState.analytics = { positivity: [], negativity: [], averageScore: [] };
        
        elements.tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <div class="empty-state-icon">📋</div>
                    <div class="empty-state-title">Data cleared</div>
                    <div class="empty-state-description">Upload a file or load sample data to begin analysis</div>
                </td>
            </tr>
        `;
        
        updateAnalytics();
        elements.btnExport.disabled = true;
        updateProgress(0, 'Ready');
        updateModelStatus('', 'Ready');
        announceToScreenReader('All data has been cleared.');
    }
});

elements.btnSample.addEventListener('click', async () => {
    const sampleData = generateSampleData();
    announceToScreenReader('Loading sample data...');
    await processDataset(sampleData, appState.currentModel);
});

elements.btnExport.addEventListener('click', exportResults);

// Settings handlers
elements.modelSelect.addEventListener('change', (e) => {
    appState.currentModel = e.target.value;
    updateModelStatus('', `Ready (${e.target.selectedOptions[0].text})`);
    
    // Re-process data if we have any
    if (appState.records.length > 0) {
        const rawData = appState.records.map(record => ({
            id: record.id,
            date: record.date,
            channel: record.channel,
            text: record.text
        }));
        processDataset(rawData, appState.currentModel);
    }
});

elements.languageSelect.addEventListener('change', (e) => {
    appState.currentLanguage = e.target.value;
    // Language selection could be used for future internationalization
});

// =========================================================================
// KEYBOARD SHORTCUTS
// =========================================================================

document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + O to open file
    if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault();
        elements.fileInput.click();
    }
    
    // Ctrl/Cmd + S to export (if data exists)
    if ((e.ctrlKey || e.metaKey) && e.key === 's' && appState.records.length > 0) {
        e.preventDefault();
        exportResults();
    }
    
    // Escape to clear search
    if (e.key === 'Escape' && elements.searchInput.value) {
        elements.searchInput.value = '';
        applyFilters();
        elements.searchInput.blur();
    }
    
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        elements.searchInput.focus();
        elements.searchInput.select();
    }
});

// =========================================================================
// RESPONSIVE TABLE HANDLING
// =========================================================================

function handleTableResize() {
    const table = document.querySelector('table');
    const container = document.querySelector('.table-wrapper');
    
    if (!table || !container) return;
    
    if (window.innerWidth < 768) {
        // Add horizontal scroll indicator for mobile
        if (table.scrollWidth > container.clientWidth) {
            container.setAttribute('data-scrollable', 'true');
        } else {
            container.removeAttribute('data-scrollable');
        }
    }
}

window.addEventListener('resize', handleTableResize);

// =========================================================================
// INITIALIZATION
// =========================================================================

function initializeApp() {
    console.log('🚀 Initializing Enhanced AI Sentiment Analysis App');
    
    // Set initial state
    updateModelStatus('', 'Ready');
    updateProgress(0, 'Ready');
    
    // Initialize empty charts
    updateSparklineChart(elements.chartPositivity, [], '#22c55e');
    updateSparklineChart(elements.chartNegativity, [], '#ef4444');
    updateSparklineChart(elements.chartAverage, [], '#3b82f6');
    
    // Focus management for initial load
    if (document.readyState === 'complete') {
        elements.dropzone.focus();
    } else {
        window.addEventListener('load', () => {
            elements.dropzone.focus();
        });
    }
    
    console.log('✅ App initialized successfully');
    announceToScreenReader('Sentiment analysis application ready. Upload a file to begin.');
}

// Start the application
initializeApp();
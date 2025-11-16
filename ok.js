const fs = require("fs");
const path = require("path");
const readline = require('readline');
const mergedData = require('./merged_output.json'); //require loads at compile time ...fs loads in runtime

// Configuration
const CONFIG = {
  LEETCODE_SESSION: "",
  CSRFTOKEN: "",
  USERNAME: "", // new: store username from token
  MAX_Q: 3691,
  TARGET_SUCCESS: 500,
  MAX_RANDOM_ATTEMPTS: 20, // Increased to find valid questions
  DELAY_BETWEEN_ATTEMPTS_MS: 10000, // 10 seconds base delay to avoid rate limiting
  DELAY_JITTER_MS: 3000, // Random jitter to avoid patterns (0-3 seconds)
  OVERALL_ATTEMPT_LIMIT: 10000, // Significantly increased for 500 questions
  MAX_RETRIES: 3, // Reduced retries to avoid hitting rate limits
  RETRY_DELAY_BASE_MS: 15000, // Base delay for exponential backoff (15 seconds)
  RATE_LIMIT_WAIT_MS: 120000, // Wait 2 minutes on rate limit (LeetCode needs more time)
  CLOUDFLARE_MAX_REJECTIONS: 10, // Increased threshold
  GRAPHQL_DELAY_MS: 2000, // Delay between GraphQL requests

  PROGRESS_FILE: "progress.json",
  SKIPPED_FILE: "skipped.log",
  DATA_FILE: mergedData
};

// Question filters (would be better to load from external files)
const PREMIUM_QUESTIONS = [156, 157, 158, 159, 161, 163, 170, 186, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 259, 261, 265, 266, 267, 269, 270, 271, 272, 276, 277, 280, 281, 285, 286, 288, 291, 293, 294, 296, 298, 302, 305, 308, 311, 314, 317, 320, 323, 325, 333, 339, 340, 346, 348, 351, 353, 356, 358, 359, 360, 361, 362, 364, 366, 369, 370, 379, 408, 411, 418, 422, 425, 426, 428, 431, 439, 444, 465, 469, 471, 484, 487, 489, 490, 499, 505, 510, 512, 527, 531, 533, 534, 536, 544, 545, 548, 549, 555, 562, 568, 569, 571, 573, 574, 578, 579, 580, 582, 588, 597, 603, 604, 612, 613, 614, 615, 616, 618, 625, 631, 634, 635, 642, 644, 651, 656, 660, 663, 666, 681, 683, 694, 702, 708, 711, 716, 723, 727, 734, 737, 742, 750, 751, 755, 758, 759, 760, 772, 774, 776, 800, 1055, 1056, 1057, 1058, 1059, 1060, 1062, 1063, 1064, 1065, 1066, 1067, 1069, 1076, 1077, 1082, 1083, 1085, 1086, 1087, 1088, 1097, 1098, 1099, 1100, 1101, 1102, 1107, 1112, 1113, 1118, 1119, 1120, 1121, 1126, 1127, 1132, 1133, 1134, 1135, 1136, 1142, 1149, 1150, 1151, 1152, 1153, 1159, 1165, 1166, 1167, 1168, 1173, 1176, 1180, 1181, 1182, 1183, 1188, 1194, 1196, 1197, 1198, 1199, 1205, 1212, 1213, 1214, 1215, 1216, 1225, 1228, 1229, 1230, 1231, 1236, 1241, 1242, 1243, 1244, 1245, 1246, 1256, 1257, 1258, 1259, 1264, 1265, 1270, 1271, 1272, 1273, 1274, 1279, 1285, 1294, 1303, 1308, 1322, 1336, 1350, 1355, 1364, 1369, 1384, 1398, 1412, 1421, 1426, 1427, 1428, 1429, 1430, 1435, 1440, 1445, 1454, 1459, 1468, 1469, 1474, 1479, 1485, 1490, 1495, 1500, 1501, 1506, 1511, 1516, 1522, 1532, 1533, 1538, 1543, 1548, 1549, 1554, 1555, 1564, 1565, 1570, 1571, 1580, 1586, 1596, 1597, 1602, 1607, 1612, 1613, 1618, 1623, 1628, 1634, 1635, 1644, 1645, 1650, 1651, 1660, 1666, 1676, 1677, 1682, 1692, 1698, 1699, 1708, 1709, 1714, 1715, 1724, 1730, 1740, 1746, 1747, 1756, 1762, 1767, 1772, 1777, 1778, 1783, 1788, 1794, 1804, 1809, 1810, 1811, 1820, 1821, 1826, 1831, 1836, 1841, 1842, 1843, 1852, 1853, 1858, 1867, 1868, 1874, 1875, 1885, 1891, 1892, 1902, 1908, 1917, 1918, 1919, 1924, 1933, 1939, 1940, 1949, 1950, 1951, 1956, 1966, 1972, 1973, 1983, 1988, 1989, 1990, 1999, 2004, 2005, 2010, 2015, 2020, 2021, 2026, 2031, 2036, 2041, 2046, 2051, 2052, 2061, 2066, 2067, 2072, 2077, 2082, 2083, 2084, 2093, 2098, 2107, 2112, 2113, 2118, 2123, 2128, 2137, 2142, 2143, 2152, 2153, 2158, 2159, 2168, 2173, 2174, 2175, 2184, 2189, 2198, 2199, 2204, 2205, 2214, 2219, 2228, 2229, 2230, 2237, 2238, 2247, 2252, 2253, 2254, 2263, 2268, 2277, 2282, 2291, 2292, 2297, 2298, 2307, 2308, 2313, 2314, 2323, 2324, 2329, 2330, 2339, 2340, 2345, 2346, 2355, 2361, 2362, 2371, 2372, 2377, 2378, 2387, 2388, 2393, 2394, 2403, 2408, 2417, 2422, 2431, 2436, 2445, 2450, 2459, 2464, 2473, 2474, 2479, 2480, 2489, 2494, 2495, 2504, 2505, 2510, 2519, 2524, 2533, 2534, 2539, 2548, 2557, 2590, 2599, 2604, 2613, 2628, 2632, 2633, 2636, 2638, 2647, 2655, 2664, 2668, 2669, 2674, 2675, 2676, 2686, 2687, 2688, 2689, 2690, 2691, 2692, 2700, 2701, 2702, 2714, 2720, 2728, 2737, 2738, 2743, 2752, 2753, 2754, 2755, 2756, 2757, 2758, 2759, 2764, 2773, 2774, 2775, 2776, 2777, 2782, 2783, 2792, 2793, 2794, 2795, 2796, 2797, 2802, 2803, 2804, 2805, 2814, 2819, 2820, 2821, 2822, 2823, 2832, 2837, 2838, 2847, 2852, 2853, 2854, 2863, 2868, 2892, 2893, 2898, 2907, 2912, 2921, 2922, 2927, 2936, 2941, 2950, 2955, 2964, 2969, 2978, 2979, 2984, 2985, 2986, 2987, 2988, 2989, 2990, 2991, 2992, 2993, 2994, 2995, 3004, 3009, 3018, 3023, 3032, 3037, 3050, 3051, 3052, 3053, 3054, 3055, 3056, 3057, 3058, 3059, 3060, 3061, 3062, 3063, 3064, 3073, 3078, 3087, 3088, 3089, 3094, 3103, 3104, 3109, 3118, 3119, 3124, 3125, 3126, 3135, 3140, 3141, 3150, 3155, 3156, 3157, 3166, 3167, 3172, 3173, 3182, 3183, 3188, 3189, 3198, 3199, 3204, 3205, 3214, 3215, 3221, 3230, 3231, 3236, 3237, 3246, 3247, 3252, 3253, 3262, 3263, 3268, 3269, 3278, 3279, 3284, 3293, 3294, 3299, 3308, 3313, 3322, 3323, 3328, 3329, 3338, 3339, 3344, 3353, 3358, 3359, 3368, 3369, 3383, 3384, 3385, 3390, 3391, 3400, 3401, 3406, 3415, 3416, 3422, 3431, 3437, 3450, 3460, 3466, 3476, 3481, 3491, 3496, 3506, 3511, 3520, 3526, 3535, 3540, 3549, 3555, 3565, 3571, 3581, 3595, 3596, 3610, 3616, 3631, 3632, 3641, 3647, 3656, 3662, 3667, 3672, 3682, 3687];

const DB_QUESTIONS = [175, 176, 177, 178, 180, 181, 182, 183, 184, 185, 196, 197, 262, 511, 512, 534, 550, 569, 570, 571, 574, 577, 578, 579, 580, 584, 585, 586, 595, 596, 597, 601, 602, 603, 607, 608, 610, 612, 613, 614, 615, 618, 619, 620, 626, 627, 1045, 1050, 1068, 1069, 1070, 1075, 1076, 1077, 1082, 1083, 1084, 1097, 1098, 1107, 1112, 1113, 1126, 1127, 1132, 1141, 1142, 1148, 1149, 1158, 1159, 1164, 1173, 1174, 1179, 1193, 1194, 1204, 1205, 1211, 1212, 1225, 1241, 1251, 1264, 1270, 1280, 1285, 1294, 1303, 1308, 1321, 1322, 1327, 1336, 1341, 1350, 1355, 1364, 1369, 1378, 1384, 1393, 1398, 1407, 1412, 1421, 1435, 1440, 1445, 1454, 1459, 1468, 1479, 1484, 1495, 1501, 1511, 1517, 1527, 1532, 1543, 1549, 1555, 1565, 1571, 1581, 1587, 1596, 1607, 1613, 1623, 1633, 1635, 1645, 1651, 1661, 1667, 1677, 1683, 1693, 1699, 1709, 1715, 1729, 1731, 1741, 1747, 1757, 1767, 1777, 1783, 1789, 1795, 1809, 1811, 1821, 1831, 1841, 1843, 1853, 1867, 1873, 1875, 1890, 1892, 1907, 1917, 1919, 1934, 1939, 1949, 1951, 1965, 1972, 1978, 1988, 1990, 2004, 2010, 2020, 2026, 2041, 2051, 2066, 2072, 2082, 2084, 2112, 2118, 2142, 2153, 2159, 2173, 2175, 2199, 2205, 2228, 2230, 2238, 2252, 2253, 2292, 2298, 2308, 2314, 2324, 2329, 2339, 2346, 2356, 2362, 2372, 2377, 2388, 2394, 2474, 2480, 2494, 2504, 2668, 2669, 2686, 2687, 2688, 2701, 2720, 2738, 2752, 2783, 2837, 2853, 2854, 2893, 2922, 2978, 2984, 2985, 2986, 2987, 2988, 2989, 2990, 2991, 2993, 2994, 2995, 3050, 3051, 3052, 3053, 3054, 3055, 3056, 3057, 3058, 3059, 3060, 3061, 3087, 3089, 3103, 3118, 3124, 3126, 3140, 3150, 3156, 3166, 3172, 3182, 3188, 3198, 3204, 3214, 3220, 3230, 3236, 3246, 3252, 3262, 3268, 3278, 3293, 3308, 3322, 3328, 3338, 3358, 3368, 3374, 3384, 3390, 3401, 3415, 3421, 3436, 3451, 3465, 3475, 3482, 3497, 3521, 3554, 3564, 3570, 3580, 3586, 3601, 3611];

class LeetCodeSubmitter {
  constructor() {
    this.progress = {};
    this.doneQuestions = [];
    this.cloudflareRejections = 0;
    this.excludeSet = new Set();
    this.rateLimitCount = 0;
    this.consecutiveFailures = 0;
    this.questionDatabase = new Map(); // Indexed database for O(1) lookups
    this.validQuestionIds = new Set(); // Set of valid question IDs that exist in database
    this.HEADERS={
      "Content-Type": "application/json",
      "Origin": "https://leetcode.com",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "x-csrftoken": CONFIG.CSRFTOKEN,
      "Cookie": `LEETCODE_SESSION=${CONFIG.LEETCODE_SESSION}; csrftoken=${CONFIG.CSRFTOKEN};`
    };
    this.initializeDatabase();
  }

  // Initialize and validate the question database
  initializeDatabase() {
    console.log("📚 Initializing question database...");
    const data = CONFIG.DATA_FILE;
    
    if (!Array.isArray(data) || data.length === 0) {
      console.error("❌ Invalid or empty database!");
      throw new Error("Question database is invalid or empty");
    }

    let validCount = 0;
    let withCodeCount = 0;
    
    for (const problem of data) {
      if (!problem.id || !problem.leetcode_url) {
        console.warn(`⚠️ Skipping invalid problem entry: ${JSON.stringify(problem)}`);
        continue;
      }

      const qid = problem.id;
      const qidStr = String(qid);
      
      // Index by ID for fast lookup
      this.questionDatabase.set(qidStr, problem);
      this.validQuestionIds.add(qidStr);
      validCount++;

      // Only count as valid if it has code URL
      if (problem.walkcc_url && problem.walkcc_url.trim().length > 0) {
        withCodeCount++;
      }
    }

    console.log(`✅ Database initialized: ${validCount} total questions, ${withCodeCount} with code URLs`);
    
    // Update MAX_Q to match actual database size
    const maxId = Math.max(...Array.from(this.validQuestionIds).map(id => parseInt(id)));
    if (maxId !== CONFIG.MAX_Q) {
      console.log(`ℹ️ Updating MAX_Q from ${CONFIG.MAX_Q} to ${maxId} based on database`);
      CONFIG.MAX_Q = maxId;
    }

    // Validate database integrity
    this.validateDatabase();
  }

  // Validate database integrity
  validateDatabase() {
    const issues = [];
    
    // Check for duplicate IDs
    const ids = Array.from(this.validQuestionIds);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length > 0) {
      issues.push(`Duplicate IDs found: ${duplicates.join(', ')}`);
    }

    // Check for missing required fields
    let missingFields = 0;
    for (const [id, problem] of this.questionDatabase) {
      if (!problem.leetcode_url) missingFields++;
    }
    if (missingFields > 0) {
      issues.push(`${missingFields} questions missing leetcode_url`);
    }

    if (issues.length > 0) {
      console.warn("⚠️ Database validation issues:");
      issues.forEach(issue => console.warn(`  - ${issue}`));
    } else {
      console.log("✅ Database validation passed");
    }
  }

  // Utility functions
  randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Sleep with jitter to avoid patterns
  sleepWithJitter(baseMs, jitterMs = CONFIG.DELAY_JITTER_MS) {
    const jitter = this.randInt(0, jitterMs);
    const totalDelay = baseMs + jitter;
    return this.sleep(totalDelay);
  }

  // File operations
  loadProgress() {
    try {
      if (fs.existsSync(CONFIG.PROGRESS_FILE)) {
        const raw = fs.readFileSync(CONFIG.PROGRESS_FILE, "utf8");
        this.progress = JSON.parse(raw || "{}");
      }
    } catch (e) {
      console.error("Failed to load progress:", e.message);
      this.progress = {};
    }
  }

  saveProgress() {
    try {
      fs.writeFileSync(CONFIG.PROGRESS_FILE, JSON.stringify(this.progress, null, 2));
    } catch (e) {
      console.error("Failed to save progress:", e.message);
    }
  }

  logSkip(qnum, reason) {
    try {
      fs.appendFileSync(CONFIG.SKIPPED_FILE, `${qnum}: ${reason}\n`);
    } catch (e) {
      console.error("Failed to write skip log:", e.message);
    }
    console.warn(`⚠️ Skipping #${qnum}: ${reason}`);
  }

  // GraphQL operations with retry logic
  async fetchGraphQL(payload, retries = 3) {
    // Add delay before GraphQL requests to avoid rate limiting
    await this.sleep(CONFIG.GRAPHQL_DELAY_MS);
    
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const resp = await fetch("https://leetcode.com/graphql/", {
          method: "POST",
          headers: this.HEADERS,
          body: JSON.stringify(payload),
        });
        
        if (resp.status === 429) {
          const waitTime = CONFIG.RATE_LIMIT_WAIT_MS * (attempt + 1);
          console.warn(`⏳ GraphQL rate limited. Waiting ${waitTime/1000}s before retry ${attempt + 1}/${retries}...`);
          await this.sleep(waitTime);
          continue;
        }
        
        if (resp.ok) {
          return await resp.json();
        }
        
        if (attempt < retries - 1) {
          const delay = CONFIG.RETRY_DELAY_BASE_MS * Math.pow(2, attempt);
          await this.sleepWithJitter(delay);
        }
      } catch (e) {
        if (attempt === retries - 1) {
          console.error("GraphQL fetch exception:", e.message);
          return null;
        }
        const delay = CONFIG.RETRY_DELAY_BASE_MS * Math.pow(2, attempt);
        await this.sleepWithJitter(delay);
      }
    }
    return null;
  }

  async fetchSolvedQuestions() {
    const solved = new Set();
    let skip = 0;

    while (skip <= 3700) {
      const payload = {
        operationName: "problemsetQuestionListV2",
        query: `query problemsetQuestionListV2($filters: QuestionFilterInput, $limit: Int, $searchKeyword: String, $skip: Int, $sortBy: QuestionSortByInput, $categorySlug: String) {
          problemsetQuestionListV2(
            filters: $filters
            limit: $limit
            searchKeyword: $searchKeyword
            skip: $skip
            sortBy: $sortBy
            categorySlug: $categorySlug
          ) {
            questions {
              questionFrontendId
              status
            }
            hasMore
          }
        }`,
        variables: {
          skip,
          limit: 100,
          categorySlug: "all-code-essentials",
          filters: { filterCombineType: "ALL", statusFilter: { questionStatuses: [], operator: "IS" } },
          sortBy: { sortField: "LAST_SUBMITTED_TIME", sortOrder: "DESCENDING" },
          searchKeyword: ""
        }
      };

      const data = await this.fetchGraphQL(payload);
      if (!data) break;

      const questions = data?.data?.problemsetQuestionListV2?.questions || [];
      if (questions.length === 0) break;

      // Add solved questions
      questions
        .filter(q => q.status === "SOLVED")
        .forEach(q => solved.add(parseInt(q.questionFrontendId, 10)));

      // Check if we should continue
      const hasMore = data?.data?.problemsetQuestionListV2?.hasMore || false;
      const lastQuestionSolved = questions[questions.length - 1]?.status === "SOLVED";
      
      if (!hasMore || !lastQuestionSolved) break;
      skip += 100;
    }

    return Array.from(solved);
  }
  // Question data extraction with retry logic
  async extractQuestionData(qnum, retries = 3) {
    try {
      const qidStr = String(qnum);
      
      // Use indexed database for O(1) lookup
      const problem = this.questionDatabase.get(qidStr);
      if (!problem) {
        console.warn(`⚠️ Question #${qnum} not found in database`);
        return [null, null];
      }

      const leetcodeUrl = problem.leetcode_url;
      const walkccUrl = problem.walkcc_url;

      if (!walkccUrl || walkccUrl.trim().length === 0) {
        return [leetcodeUrl, null];
      }
      
      // Retry fetching code
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const resp = await fetch(walkccUrl, { 
            method: 'GET',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });
          if (resp.ok) {
            const code = await resp.text();
            if (code && code.trim().length > 0) {
              return [leetcodeUrl, code];
            }
          }
          if (attempt < retries - 1) {
            await this.sleep(2000 * (attempt + 1));
          }
        } catch (e) {
          if (attempt === retries - 1) {
            console.error(`Failed to fetch code after ${retries} attempts:`, e.message);
          } else {
            await this.sleep(2000 * (attempt + 1));
          }
        }
      }
      return [leetcodeUrl, null];
    } catch (e) {
      console.error("Error extracting question data:", e.message);
      return [null, null];
    }
  }

  // LeetCode submission
  async getQuestionId(slug) {
    const payload = {
      operationName: "questionData",
      variables: { titleSlug: slug },
      query: `query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) { questionId }
      }`
    };

    const data = await this.fetchGraphQL(payload);
    return data?.data?.question?.questionId || null;
  }

  async submitToLeetCode(leetcodeUrl, code, retries = CONFIG.MAX_RETRIES) {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const slug = leetcodeUrl.replace(/\/+$/, "").split("/").pop();
        
        // Add delay before getting question ID
        if (attempt > 0) {
          await this.sleepWithJitter(CONFIG.RETRY_DELAY_BASE_MS * Math.pow(2, attempt - 1));
        }
        
        const questionId = await this.getQuestionId(slug);
        if (!questionId) {
          if (attempt < retries - 1) {
            await this.sleepWithJitter(CONFIG.RETRY_DELAY_BASE_MS * Math.pow(2, attempt));
            continue;
          }
          return [400, { error: "Could not fetch questionId" }];
        }

        // Add delay before submission
        await this.sleepWithJitter(2000); // 2-5 seconds before submission

        const url = `https://leetcode.com/problems/${slug}/submit/`;
        const headers = { ...this.HEADERS, Referer: leetcodeUrl };
        const payload = { lang: "java", question_id: String(questionId), typed_code: code };

        const resp = await fetch(url, { 
          method: "POST", 
          headers, 
          body: JSON.stringify(payload) 
        });
        const respText = await resp.text().catch(() => "");
        
        // Handle rate limiting with exponential backoff
        if (resp.status === 429) {
          this.rateLimitCount++;
          const waitTime = CONFIG.RATE_LIMIT_WAIT_MS * (attempt + 1);
          console.warn(`⏳ Rate limited (429). Waiting ${waitTime/1000}s before retry ${attempt + 1}/${retries}...`);
          console.warn(`   This is normal - LeetCode has strict rate limits. Please be patient.`);
          await this.sleep(waitTime);
          continue;
        }
        
        if (resp.status === 403 || respText.toLowerCase().includes("cloudflare")) {
          this.cloudflareRejections++;
          if (attempt < retries - 1) {
            const waitTime = CONFIG.RATE_LIMIT_WAIT_MS * (attempt + 2);
            console.warn(`🚫 Cloudflare detected. Waiting ${waitTime/1000}s before retry...`);
            await this.sleep(waitTime);
            continue;
          }
          return [resp.status, { error: "Blocked by Cloudflare or rate-limited", raw: respText }];
        }

        try {
          return [resp.status, JSON.parse(respText)];
        } catch {
          return [resp.status, { raw: respText }];
        }

      } catch (e) {
        if (attempt === retries - 1) {
          return [500, { error: e.message }];
        }
        await this.sleepWithJitter(CONFIG.RETRY_DELAY_BASE_MS * Math.pow(2, attempt));
      }
    }
    return [500, { error: "Max retries exceeded" }];
  }

  // Question selection - improved to find valid questions from database
  getRandomQuestion() {
    let attempts = 0;
    const maxAttempts = CONFIG.MAX_RANDOM_ATTEMPTS;
    
    // Convert valid question IDs to array for random selection
    const validIds = Array.from(this.validQuestionIds);
    if (validIds.length === 0) {
      console.error("❌ No valid questions in database!");
      return null;
    }
    
    while (attempts < maxAttempts) {
      // Select random question from valid database IDs
      const randomIndex = this.randInt(0, validIds.length - 1);
      const qnumStr = validIds[randomIndex];
      const qnum = parseInt(qnumStr);
      
      // Verify question exists in database and has code
      const problem = this.questionDatabase.get(qnumStr);
      if (!problem || !problem.walkcc_url || problem.walkcc_url.trim().length === 0) {
        attempts++;
        continue;
      }
      
      // Skip if in exclude set
      if (!this.excludeSet.has(qnumStr)) {
        // Also check if it's already failed in progress (but allow retry after some time)
        const progressEntry = this.progress[qnumStr];
        if (!progressEntry || progressEntry === false) {
          return qnum;
        }
      }
      attempts++;
    }
    
    // If random selection fails, try sequential search through valid questions
    console.log("⚠️ Random selection exhausted, trying sequential search through database...");
    const sortedIds = validIds.map(id => parseInt(id)).sort((a, b) => a - b);
    
    for (const qnum of sortedIds) {
      const qnumStr = String(qnum);
      
      // Verify question has code
      const problem = this.questionDatabase.get(qnumStr);
      if (!problem || !problem.walkcc_url || problem.walkcc_url.trim().length === 0) {
        continue;
      }
      
      if (!this.excludeSet.has(qnumStr)) {
        const progressEntry = this.progress[qnumStr];
        if (!progressEntry || progressEntry === false) {
          return qnum;
        }
      }
    }
    
    return null;
  }

  //**********new function */
  buildExcludeSet() {
    // Add premium and database questions (only if they exist in database)
    [...PREMIUM_QUESTIONS, ...DB_QUESTIONS].forEach(q => {
      const qidStr = String(q);
      if (this.validQuestionIds.has(qidStr)) {
        this.excludeSet.add(qidStr);
      }
    });
    
    // Add solved questions (only if they exist in database)
    this.doneQuestions.forEach(q => {
      const qidStr = String(q);
      if (this.validQuestionIds.has(qidStr)) {
        this.excludeSet.add(qidStr);
      }
    });
    
    // Add already successful progress (only if they exist in database)
    Object.entries(this.progress)
      .filter(([qnum, success]) => success && this.validQuestionIds.has(qnum))
      .forEach(([qnum, _]) => this.excludeSet.add(qnum));
    
    // Also exclude questions without code URLs
    let excludedNoCode = 0;
    for (const [qidStr, problem] of this.questionDatabase) {
      if (!problem.walkcc_url || problem.walkcc_url.trim().length === 0) {
        this.excludeSet.add(qidStr);
        excludedNoCode++;
      }
    }
    if (excludedNoCode > 0) {
      console.log(`ℹ️ Excluding ${excludedNoCode} questions without code URLs`);
    }
  }

  // Main execution
  async run() {
    console.log("🚀 Starting LeetCode Submitter...");
    
    // Verify database is initialized
    if (this.questionDatabase.size === 0 || this.validQuestionIds.size === 0) {
      console.error("❌ Question database not initialized properly!");
      return;
    }
    
    console.log(`📚 Database ready: ${this.validQuestionIds.size} valid questions available`);
    
    this.loadProgress();
    this.doneQuestions = await this.fetchSolvedQuestions();
    
    if (!this.doneQuestions?.length) {
      console.warn("⚠️ Failed to retrieve solved questions. Continuing with empty list.");
      this.doneQuestions = [];
    } else {
      console.log(`ℹ️ Found ${this.doneQuestions.length} solved questions.`);
    }

    this.buildExcludeSet();
    const availableQuestions = this.validQuestionIds.size - this.excludeSet.size;
    console.log(`📊 Excluding ${this.excludeSet.size} question ids.`);
    console.log(`✅ ${availableQuestions} questions available for submission`);
    
    if (availableQuestions < CONFIG.TARGET_SUCCESS) {
      console.warn(`⚠️ Warning: Only ${availableQuestions} questions available, but target is ${CONFIG.TARGET_SUCCESS}`);
      console.warn(`   The script will attempt to complete as many as possible.`);
    }

    let successCount = 0;
    let totalAttempts = 0;

    while (successCount < CONFIG.TARGET_SUCCESS && 
           this.cloudflareRejections < CONFIG.CLOUDFLARE_MAX_REJECTIONS && 
           totalAttempts < CONFIG.OVERALL_ATTEMPT_LIMIT) {
      totalAttempts++;
      
      // Show progress every 10 attempts
      if (totalAttempts % 10 === 0) {
        console.log(`\n📊 Progress: ${successCount}/${CONFIG.TARGET_SUCCESS} successes | ${totalAttempts} total attempts`);
      }
      
      const qnum = this.getRandomQuestion();
      if (!qnum) {
        console.warn("⚠️ No more valid questions found. Exiting.");
        break;
      }

      const result = await this.processQuestion(qnum);
      if (result === "SUCCESS") {
        successCount++;
        this.excludeSet.add(String(qnum));
        this.consecutiveFailures = 0; // Reset failure counter on success
        console.log(`🎯 Progress: ${successCount}/${CONFIG.TARGET_SUCCESS} questions completed!`);
      } else if (result === "RATE_LIMITED") {
        // Don't increment failure counter for rate limits, just wait longer
        console.warn(`⏳ Rate limited. Waiting longer before next attempt...`);
        console.warn(`   LeetCode rate limits are strict. This is expected behavior.`);
        await this.sleep(CONFIG.RATE_LIMIT_WAIT_MS);
        continue; // Skip the normal delay below
      } else if (result === "BLOCKED" || result === "FAILED") {
        this.consecutiveFailures++;
        // If too many consecutive failures, wait longer
        if (this.consecutiveFailures >= 5) {
          console.warn(`⚠️ ${this.consecutiveFailures} consecutive failures. Waiting longer...`);
          await this.sleepWithJitter(CONFIG.DELAY_BETWEEN_ATTEMPTS_MS * 3);
          this.consecutiveFailures = 0; // Reset after waiting
          continue; // Skip the normal delay below
        }
      }

      // Dynamic delay based on rate limit count with jitter
      const baseDelay = this.rateLimitCount > 0 
        ? CONFIG.DELAY_BETWEEN_ATTEMPTS_MS * 2 
        : CONFIG.DELAY_BETWEEN_ATTEMPTS_MS;
      await this.sleepWithJitter(baseDelay);
    }

    this.showSummary(successCount, totalAttempts);

    console.log("Press any key to exit...");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.once('data', () => process.exit(0));
  }

  async processQuestion(qnum) {
    console.log(`\n🔎 Attempting question #${qnum}...`);
    const qidStr = String(qnum);

    // Verify question exists in database
    if (!this.validQuestionIds.has(qidStr)) {
      this.logSkip(qnum, "Question not found in database");
      return "SKIP";
    }

    // Skip if already successfully completed
    if (this.progress[qidStr] === true) {
      this.logSkip(qnum, "Already successfully completed");
      return "SKIP";
    }

    const [leetcodeUrl, code] = await this.extractQuestionData(qnum);
    if (!leetcodeUrl) { 
      this.logSkip(qnum, "LeetCode URL not found"); 
      this.updateProgress(qidStr, false); 
      return "SKIP"; 
    }
    if (leetcodeUrl.toLowerCase().includes("premium")) { 
      this.logSkip(qnum, "LeetCode page is premium"); 
      this.updateProgress(qidStr, false); 
      return "SKIP"; 
    }
    if (!code || code.trim().length === 0) { 
      this.logSkip(qnum, "No code found"); 
      this.updateProgress(qidStr, false); 
      return "SKIP"; 
    }

    return await this.submitQuestion(qnum, leetcodeUrl, code, qidStr);
  }

  async submitQuestion(qnum, leetcodeUrl, code, qidStr) {
    const [status, respData] = await this.submitToLeetCode(leetcodeUrl, code);
    const respText = JSON.stringify(respData || {});

    // Handle rate limiting - already handled in submitToLeetCode with retries
    if (status === 429) {
      this.rateLimitCount++;
      console.warn(`⏳ Rate limited for question #${qnum}. Will retry later.`);
      // Don't mark as failed, allow retry
      return "RATE_LIMITED";
    }

    if (status === 403 || respText.toLowerCase().includes("cloudflare")) {
      this.cloudflareRejections++;
      console.warn(`🚫 Cloudflare detected (count ${this.cloudflareRejections}/${CONFIG.CLOUDFLARE_MAX_REJECTIONS})`);
      this.logSkip(qnum, `blocked (status ${status})`);
      this.updateProgress(qidStr, false);
      return "BLOCKED";
    }

    if (status !== 200) { 
      console.warn(`⚠️ HTTP status ${status} for question #${qnum}`);
      this.logSkip(qnum, `HTTP status ${status}`); 
      this.updateProgress(qidStr, false); 
      return "FAILED"; 
    }

    if (this.isSubmissionSuccessful(respData, respText)) {
      console.log("\n📝 Solution for #"+qnum+":\n"+ "=".repeat(50) + "\n" + code.substring(0, 500) + (code.length > 500 ? "...\n[Code truncated]" : "") + "\n" + "=".repeat(50));
      console.log(`✅ Submitted successfully for #${qnum}!`);

      // Log profile link
      if (this.username) console.log(`🔗 Check your LeetCode profile: https://leetcode.com/u/${this.username}/`);

      this.updateProgress(qidStr, true);
      this.rateLimitCount = 0; // Reset on success
      return "SUCCESS";
    } else {
      console.warn(`⚠️ Submission response indicates failure for question #${qnum}`);
      this.logSkip(qnum, "submission failed");
      this.updateProgress(qidStr, false);
      return "FAILED";
    }
  }

  isSubmissionSuccessful(respData, respText) {
    return respData?.submission_id || respData?.submissionId || respText.includes("submission_id") || respText.toLowerCase().includes("success");
  }

  updateProgress(qidStr, success) {
    this.progress[qidStr] = success;
    this.saveProgress();
  }

  showSummary(successCount, totalAttempts) {
    console.log("\n" + "=".repeat(50));
    console.log("======= RUN SUMMARY =======");
    console.log("=".repeat(50));
    console.log(`✅ Successes: ${successCount}/${CONFIG.TARGET_SUCCESS}`);
    console.log(`📊 Total attempts: ${totalAttempts}`);
    console.log(`🚫 Cloudflare rejections: ${this.cloudflareRejections}`);
    console.log(`⏳ Rate limit events: ${this.rateLimitCount}`);
    const successRate = totalAttempts > 0 ? ((successCount / totalAttempts) * 100).toFixed(2) : 0;
    console.log(`📈 Success rate: ${successRate}%`);
    
    if (this.cloudflareRejections >= CONFIG.CLOUDFLARE_MAX_REJECTIONS) {
      console.warn("⚠️ Aborted due to Cloudflare blocking");
    } else if (successCount >= CONFIG.TARGET_SUCCESS) {
      console.log("🎉🎉🎉 TARGET ACHIEVED! 🎉🎉🎉");
      console.log(`Successfully completed ${successCount} questions!`);
    } else if (totalAttempts >= CONFIG.OVERALL_ATTEMPT_LIMIT) {
      console.warn("⚠️ Reached maximum attempt limit");
    } else {
      console.log("ℹ️ Finished without achieving target");
    }
    console.log("=".repeat(50));
  }
}

function decodeString(encoded) {
  let length = '';
  let i = 0;
  while (!isNaN(encoded[i])) { length += encoded[i]; i++; }
  length = parseInt(length);
  const originalStr = encoded.substr(i, length);
  return { length, originalStr, nextIndex: i + length };
}

function decodeJWT(token) {
  try {
    const payload = token.split('.')[1]; // JWT = header.payload.signature
    const decoded = Buffer.from(payload, 'base64').toString('utf8');
    return JSON.parse(decoded);
  } catch (e) {
    return null;
  }
}

// Run if called directly
if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (question) => new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));

  (async () => {
    const temp = await ask("To get Merge Token, use the project Chrome extension: https://github.com/Omkumar2003/LeetcodeAutomater/releases/download/1.04/LeetCode-Token-Viewer.zip \nEnter Merge Token: ");
    const obj1 = decodeString(temp);
    CONFIG.LEETCODE_SESSION = obj1.originalStr;
    const obj2 = decodeString(temp.substr(obj1.nextIndex));
    CONFIG.CSRFTOKEN = obj2.originalStr;

    rl.close();

    const submitter = new LeetCodeSubmitter();
    const jwtPayload = decodeJWT(CONFIG.LEETCODE_SESSION);
submitter.username = jwtPayload?.user_slug || jwtPayload?.username || "yourusername";
    try { await submitter.run(); } 
    catch (err) { console.error("Unhandled error:", err); }
  })();
}

module.exports = LeetCodeSubmitter;

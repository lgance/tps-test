const axios = require('axios');

class TPSTester {
  constructor(options = {}) {
    this.url = options.url || 'http://localhost:3000';
    this.concurrent = options.concurrent || 10;
    this.duration = options.duration || 30; // seconds
    this.method = options.method || 'GET';
    this.data = options.data || null;
    this.headers = options.headers || {};
    
    this.results = {
      totalRequests: 0,
      successCount: 0,
      errorCount: 0,
      totalResponseTime: 0,
      minResponseTime: Infinity,
      maxResponseTime: 0,
      startTime: null,
      endTime: null,
      errors: [],
      lastSecondRequests: 0,
      lastSecondTime: Date.now()
    };
    
    this.isRunning = false;
  }

  async makeRequest() {
    const startTime = Date.now();
    
    try {
      const config = {
        method: this.method,
        url: this.url,
        headers: this.headers,
        timeout: 30000 // 30초 타임아웃
      };
      
      if (this.data && (this.method === 'POST' || this.method === 'PUT')) {
        config.data = this.data;
      }
      
      const response = await axios(config);
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      this.results.totalRequests++;
      this.results.successCount++;
      this.results.totalResponseTime += responseTime;
      this.results.minResponseTime = Math.min(this.results.minResponseTime, responseTime);
      this.results.maxResponseTime = Math.max(this.results.maxResponseTime, responseTime);
      
      return { success: true, responseTime, status: response.status };
    } catch (error) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      this.results.totalRequests++;
      this.results.errorCount++;
      this.results.errors.push({
        message: error.message,
        responseTime
      });
      
      return { success: false, responseTime, error: error.message };
    }
  }

  async runConcurrentRequests() {
    const promises = [];
    
    for (let i = 0; i < this.concurrent; i++) {
      promises.push(this.makeRequest());
    }
    
    return Promise.all(promises);
  }

  calculateStats() {
    const { totalResponseTime, minResponseTime, maxResponseTime, startTime, endTime, totalRequests, successCount, errorCount } = this.results;
    
    if (totalRequests === 0) {
      return {
        tps: 0,
        avgResponseTime: 0,
        minResponseTime: 0,
        maxResponseTime: 0,
        successRate: 0
      };
    }
    
    const currentTime = endTime || Date.now();
    const duration = (currentTime - startTime) / 1000; // seconds
    const tps = duration > 0 ? totalRequests / duration : 0;
    const avgResponseTime = totalResponseTime / totalRequests;
    const successRate = (successCount / totalRequests) * 100;
    
    return {
      tps: parseFloat(tps.toFixed(2)),
      avgResponseTime: parseFloat(avgResponseTime.toFixed(2)),
      minResponseTime: minResponseTime === Infinity ? 0 : minResponseTime,
      maxResponseTime,
      successRate: parseFloat(successRate.toFixed(2)),
      totalRequests,
      successCount,
      errorCount,
      duration: parseFloat(duration.toFixed(2))
    };
  }

  printProgress(stats) {
    const now = Date.now();
    const timeSinceLastSecond = (now - this.results.lastSecondTime) / 1000;
    const currentTPS = timeSinceLastSecond > 0 
      ? Math.round((this.results.totalRequests - this.results.lastSecondRequests) / timeSinceLastSecond)
      : 0;
    
    // 1초마다 리셋
    if (timeSinceLastSecond >= 1) {
      this.results.lastSecondRequests = this.results.totalRequests;
      this.results.lastSecondTime = now;
    }
    
    process.stdout.write(`\r📊 현재 TPS: ${currentTPS} | 평균 TPS: ${stats.tps} | 총 요청: ${stats.totalRequests} | 성공: ${stats.successCount} | 실패: ${stats.errorCount} | 평균응답: ${stats.avgResponseTime}ms`);
  }

  async start() {
    console.log('🚀 Starting TPS Test...');
    console.log(`📍 URL: ${this.url}`);
    console.log(`🔄 Concurrent: ${this.concurrent}`);
    console.log(`⏱️  Duration: ${this.duration}s`);
    console.log('─'.repeat(80));
    
    this.results.startTime = Date.now();
    this.isRunning = true;
    
    const interval = setInterval(() => {
      const currentStats = this.calculateStats();
      this.printProgress(currentStats);
    }, 1000);
    
    const endTime = Date.now() + (this.duration * 1000);
    
    // concurrent 개수만큼 worker를 동시에 실행
    const workers = [];
    for (let i = 0; i < this.concurrent; i++) {
      const worker = (async () => {
        while (Date.now() < endTime && this.isRunning) {
          await this.makeRequest();
        }
      })();
      workers.push(worker);
    }
    
    // 모든 worker 완료 대기
    await Promise.all(workers);
    
    this.results.endTime = Date.now();
    this.isRunning = false;
    clearInterval(interval);
    
    console.log('\n');
    console.log('🎯 Test Completed!');
    console.log('─'.repeat(80));
    
    const finalStats = this.calculateStats();
    this.printFinalResults(finalStats);
    
    return finalStats;
  }

  printFinalResults(stats) {
    console.log(`📈 Final Results:`);
    console.log(`   • TPS (Transactions Per Second): ${stats.tps}`);
    console.log(`   • Total Requests: ${stats.totalRequests}`);
    console.log(`   • Successful: ${stats.successCount}`);
    console.log(`   • Failed: ${stats.errorCount}`);
    console.log(`   • Success Rate: ${stats.successRate}%`);
    console.log(`   • Duration: ${stats.duration}s`);
    console.log(`   • Average Response Time: ${stats.avgResponseTime}ms`);
    console.log(`   • Min Response Time: ${stats.minResponseTime}ms`);
    console.log(`   • Max Response Time: ${stats.maxResponseTime}ms`);
    
    if (this.results.errors.length > 0) {
      console.log(`\n❌ Errors (showing first 5):`);
      this.results.errors.slice(0, 5).forEach((error, index) => {
        console.log(`   ${index + 1}. ${error.message}`);
      });
    }
  }

  stop() {
    this.isRunning = false;
  }
}

// CLI 파라미터 파싱
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {};
  
  args.forEach(arg => {
    if (arg.startsWith('--')) {
      const [key, value] = arg.split('=');
      const paramName = key.replace('--', '');
      
      if (paramName === 'concurrent' || paramName === 'duration') {
        options[paramName] = parseInt(value);
      } else {
        options[paramName] = value;
      }
    }
  });
  
  return options;
}

// 메인 실행
async function main() {
  const options = parseArgs();
  
  // 기본값 설정
  const config = {
    url: options.url || 'http://localhost:3001',
    concurrent: options.concurrent || 5,
    duration: options.duration || 10,
    method: options.method || 'GET'
  };
  
  const tester = new TPSTester(config);
  
  // Ctrl+C 핸들링
  process.on('SIGINT', () => {
    console.log('\n🛑 Test interrupted by user');
    tester.stop();
    process.exit(0);
  });
  
  try {
    const results = await tester.start();
    console.log('\n✅ Test completed successfully!');
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
}

if (require.main === module) {
  main();
}

module.exports = TPSTester;
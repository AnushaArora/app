import requests
import sys
import json
from datetime import datetime

class FocusFlowAPITester:
    def __init__(self, base_url="https://calmlearn.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    self.log_test(name, True)
                    return True, response_data
                except:
                    response_data = response.text
                    print(f"   Response: {response_data[:200]}...")
                    self.log_test(name, True)
                    return True, response_data
            else:
                try:
                    error_data = response.json()
                    error_msg = f"Expected {expected_status}, got {response.status_code}. Error: {error_data}"
                except:
                    error_msg = f"Expected {expected_status}, got {response.status_code}. Response: {response.text[:200]}"
                
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            error_msg = f"Request failed: {str(e)}"
            print(f"   Error: {error_msg}")
            self.log_test(name, False, error_msg)
            return False, {}

    def test_health_endpoints(self):
        """Test basic health endpoints"""
        print("\n" + "="*50)
        print("TESTING HEALTH ENDPOINTS")
        print("="*50)
        
        # Test root endpoint
        self.run_test("Root API Endpoint", "GET", "", 200)
        
        # Test health endpoint
        self.run_test("Health Check", "GET", "health", 200)

    def test_auth_flow(self):
        """Test complete authentication flow"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION FLOW")
        print("="*50)
        
        # Test user registration
        timestamp = datetime.now().strftime("%H%M%S")
        test_email = f"testuser{timestamp}@focusflow.com"
        test_password = "test123456"
        test_name = "Test User"
        
        registration_data = {
            "email": test_email,
            "password": test_password,
            "name": test_name
        }
        
        success, response = self.run_test(
            "User Registration", 
            "POST", 
            "auth/register", 
            200, 
            registration_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            print(f"   User ID: {self.user_id}")
            print(f"   Assessment completed: {response['user']['has_completed_assessment']}")
        
        # Test user login
        login_data = {
            "email": test_email,
            "password": test_password
        }
        
        success, response = self.run_test(
            "User Login", 
            "POST", 
            "auth/login", 
            200, 
            login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Login token: {self.token[:20]}...")
        
        # Test get current user
        self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_assessment_flow(self):
        """Test assessment functionality"""
        print("\n" + "="*50)
        print("TESTING ASSESSMENT FLOW")
        print("="*50)
        
        if not self.token:
            print("❌ Skipping assessment tests - no auth token")
            return
        
        # Test get assessment questions
        self.run_test("Get Assessment Questions", "GET", "assessment/questions", 200)
        
        # Test submit assessment
        sample_answers = {
            "answers": [
                {"question_id": "focus_duration", "answer": "20_30"},
                {"question_id": "break_duration", "answer": "less_10"},
                {"question_id": "content_format", "answer": "bionic"},
                {"question_id": "detail_preference", "answer": "medium"},
                {"question_id": "color_theme", "answer": "light"},
                {"question_id": "progress_tracking", "answer": "visible"},
                {"question_id": "energy_level", "answer": "medium"},
                {"question_id": "scroll_speed", "answer": "normal"}
            ]
        }
        
        self.run_test(
            "Submit Assessment", 
            "POST", 
            "assessment/submit", 
            200, 
            sample_answers
        )

    def test_preferences_api(self):
        """Test preferences functionality"""
        print("\n" + "="*50)
        print("TESTING PREFERENCES API")
        print("="*50)
        
        if not self.token:
            print("❌ Skipping preferences tests - no auth token")
            return
        
        # Test get preferences
        self.run_test("Get User Preferences", "GET", "preferences", 200)
        
        # Test update preferences
        preference_update = {
            "focus_session_length": 30,
            "color_theme": "dark"
        }
        
        self.run_test(
            "Update Preferences", 
            "PATCH", 
            "preferences", 
            200, 
            preference_update
        )

    def test_content_processing(self):
        """Test content processing functionality"""
        print("\n" + "="*50)
        print("TESTING CONTENT PROCESSING")
        print("="*50)
        
        if not self.token:
            print("❌ Skipping content tests - no auth token")
            return
        
        # Test text content processing
        content_data = {
            "title": "Test Content",
            "text": "This is a sample text for bionic reading conversion. It helps students focus better while studying complex materials. The bionic reading format highlights the first part of each word to improve reading speed and comprehension.",
            "output_format": "bionic"
        }
        
        success, response = self.run_test(
            "Process Text Content", 
            "POST", 
            "content/process/text", 
            200, 
            content_data
        )
        
        content_id = None
        if success and 'content_id' in response:
            content_id = response['content_id']
            print(f"   Content ID: {content_id}")
            
            # Verify bionic text was generated
            if 'bionic_text' in response and response['bionic_text']:
                print("   ✅ Bionic text generated successfully")
            else:
                print("   ⚠️ Bionic text not generated")
        
        # Test get user content list
        self.run_test("Get User Content List", "GET", "content", 200)
        
        # Test get specific content
        if content_id:
            self.run_test(
                "Get Specific Content", 
                "GET", 
                f"content/{content_id}", 
                200
            )

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n" + "="*50)
        print("TESTING DASHBOARD STATS")
        print("="*50)
        
        if not self.token:
            print("❌ Skipping dashboard tests - no auth token")
            return
        
        self.run_test("Get Dashboard Stats", "GET", "stats/dashboard", 200)

    def test_session_management(self):
        """Test session start/end functionality"""
        print("\n" + "="*50)
        print("TESTING SESSION MANAGEMENT")
        print("="*50)
        
        if not self.token:
            print("❌ Skipping session tests - no auth token")
            return
        
        # Test start session
        session_data = {
            "session_type": "focus"
        }
        
        success, response = self.run_test(
            "Start Focus Session", 
            "POST", 
            "sessions/start", 
            200, 
            session_data
        )
        
        session_id = None
        if success and 'session_id' in response:
            session_id = response['session_id']
            print(f"   Session ID: {session_id}")
        
        # Test end session
        if session_id:
            end_data = {
                "session_id": session_id,
                "duration_minutes": 25
            }
            
            self.run_test(
                "End Focus Session", 
                "POST", 
                "sessions/end", 
                200, 
                end_data
            )

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting FocusFlow API Testing")
        print(f"Backend URL: {self.base_url}")
        
        # Run test suites in order
        self.test_health_endpoints()
        self.test_auth_flow()
        self.test_assessment_flow()
        self.test_preferences_api()
        self.test_content_processing()
        self.test_dashboard_stats()
        self.test_session_management()
        
        # Print final results
        print("\n" + "="*60)
        print("FINAL TEST RESULTS")
        print("="*60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Print failed tests
        failed_tests = [t for t in self.test_results if not t['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"   - {test['test']}: {test['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = FocusFlowAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
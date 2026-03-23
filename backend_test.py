#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class TherapyCareAPITester:
    def __init__(self, base_url="https://therapist-portal-30.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()  # Use persistent session for cookies
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.admin_credentials = {
            "email": "dhruveloper2005@gmail.com",
            "password": "0312Dhruv*"
        }

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name} - PASSED")
        else:
            print(f"❌ {test_name} - FAILED: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    self.log_result(name, True, details)
                    return True, response_data
                except:
                    self.log_result(name, True, f"{details} (No JSON response)")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    error_msg = error_data.get('detail', 'Unknown error')
                    self.log_result(name, False, f"Expected {expected_status}, got {response.status_code}: {error_msg}")
                except:
                    self.log_result(name, False, f"Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            self.log_result(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_captcha_endpoint(self):
        """Test /api/auth/captcha endpoint"""
        success, response = self.run_test(
            "Captcha Generation",
            "GET",
            "auth/captcha",
            200
        )
        if success and 'captcha_id' in response and 'question' in response:
            self.captcha_data = response
            return True
        return False

    def test_patient_signup(self):
        """Test patient signup"""
        timestamp = int(time.time())
        signup_data = {
            "email": f"test.patient.{timestamp}@example.com",
            "password": "TestPass123!",
            "name": "Test Patient",
            "role": "patient",
            "height": 170.0,
            "weight": 70.0,
            "dob": "1990-01-01",
            "gender": "male",
            "blood_type": "O+",
            "allergies": "None",
            "location_city": "New York",
            "location_country": "US",
            "location_lat": 40.7128,
            "location_lng": -74.0060
        }
        
        success, response = self.run_test(
            "Patient Signup",
            "POST",
            "auth/signup",
            200,
            signup_data
        )
        
        if success and 'user_id' in response:
            self.test_patient = response
            return True
        return False

    def test_doctor_signup(self):
        """Test doctor signup"""
        timestamp = int(time.time())
        signup_data = {
            "email": f"test.doctor.{timestamp}@example.com",
            "password": "TestPass123!",
            "name": "Dr. Test Doctor",
            "role": "doctor",
            "specialization": "Psychiatrist",
            "bio": "Experienced therapist specializing in anxiety and depression",
            "experience_years": 5,
            "cost_min": 50.0,
            "cost_max": 150.0,
            "shift": "both",
            "qualifications": "MD, PhD Psychology"
        }
        
        success, response = self.run_test(
            "Doctor Signup",
            "POST",
            "auth/signup",
            200,
            signup_data
        )
        
        if success and 'user_id' in response:
            self.test_doctor = response
            return True
        return False

    def test_patient_signin_with_captcha(self):
        """Test patient signin with captcha"""
        if not hasattr(self, 'test_patient') or not hasattr(self, 'captcha_data'):
            self.log_result("Patient Signin with Captcha", False, "Prerequisites not met")
            return False
            
        # Calculate captcha answer
        question = self.captcha_data['question']
        if '+' in question:
            parts = question.split(' + ')
            answer = int(parts[0]) + int(parts[1])
        elif '-' in question:
            parts = question.split(' - ')
            answer = int(parts[0]) - int(parts[1])
        else:
            self.log_result("Patient Signin with Captcha", False, "Cannot parse captcha question")
            return False
            
        signin_data = {
            "email": self.test_patient['email'],
            "password": "TestPass123!",
            "captcha_id": self.captcha_data['captcha_id'],
            "captcha_answer": answer
        }
        
        success, response = self.run_test(
            "Patient Signin with Captcha",
            "POST",
            "auth/signin",
            200,
            signin_data
        )
        
        return success

    def test_doctor_signin_with_captcha(self):
        """Test doctor signin with captcha"""
        if not hasattr(self, 'test_doctor'):
            self.log_result("Doctor Signin with Captcha", False, "No test doctor available")
            return False
            
        # Get fresh captcha for doctor signin
        self.test_captcha_endpoint()
        
        # Calculate captcha answer
        question = self.captcha_data['question']
        if '+' in question:
            parts = question.split(' + ')
            answer = int(parts[0]) + int(parts[1])
        elif '-' in question:
            parts = question.split(' - ')
            answer = int(parts[0]) - int(parts[1])
        else:
            self.log_result("Doctor Signin with Captcha", False, "Cannot parse captcha question")
            return False
            
        signin_data = {
            "email": self.test_doctor['email'],
            "password": "TestPass123!",
            "captcha_id": self.captcha_data['captcha_id'],
            "captcha_answer": answer
        }
        
        success, response = self.run_test(
            "Doctor Signin with Captcha",
            "POST",
            "auth/signin",
            200,
            signin_data
        )
        
        return success

    def test_admin_signin(self):
        """Test admin signin (should skip captcha)"""
        # Get fresh captcha for admin signin
        self.test_captcha_endpoint()
        
        signin_data = {
            "email": self.admin_credentials["email"],
            "password": self.admin_credentials["password"],
            "captcha_id": self.captcha_data.get('captcha_id', ''),
            "captcha_answer": 0  # Admin should skip captcha validation
        }
        
        success, response = self.run_test(
            "Admin Signin",
            "POST",
            "auth/signin",
            200,
            signin_data
        )
        
        if success and response.get('role') == 'admin':
            self.admin_user = response
            return True
        return False

    def test_doctors_list_endpoint(self):
        """Test /api/doctors endpoint"""
        success, response = self.run_test(
            "Doctors List",
            "GET",
            "doctors",
            200
        )
        
        if success and isinstance(response, list):
            self.doctors_list = response
            return True
        return False

    def test_doctors_filtering(self):
        """Test doctors endpoint with filters"""
        # Test shift filter
        success1, _ = self.run_test(
            "Doctors List - Morning Shift Filter",
            "GET",
            "doctors?shift=morning",
            200
        )
        
        # Test price sorting
        success2, _ = self.run_test(
            "Doctors List - Price Sort Low to High",
            "GET",
            "doctors?sort_price=low_to_high",
            200
        )
        
        # Test search
        success3, _ = self.run_test(
            "Doctors List - Search",
            "GET",
            "doctors?search=test",
            200
        )
        
        return success1 and success2 and success3

    def test_consultation_booking(self):
        """Test consultation booking"""
        if not hasattr(self, 'test_doctor'):
            self.log_result("Consultation Booking", False, "No test doctor available")
            return False
            
        booking_data = {
            "doctor_id": self.test_doctor['user_id'],
            "date": "2024-12-31",
            "time_slot": "10:00"
        }
        
        success, response = self.run_test(
            "Consultation Booking",
            "POST",
            "consultations",
            200,
            booking_data
        )
        
        if success and 'consultation_id' in response:
            self.test_consultation = response
            return True
        return False

    def test_patient_consultations(self):
        """Test getting patient consultations"""
        success, response = self.run_test(
            "Patient Consultations List",
            "GET",
            "consultations/patient",
            200
        )
        return success

    def test_doctor_consultations(self):
        """Test getting doctor consultations"""
        success, response = self.run_test(
            "Doctor Consultations List",
            "GET",
            "consultations/doctor",
            200
        )
        return success

    def test_patient_dashboard(self):
        """Test patient dashboard endpoint"""
        success, response = self.run_test(
            "Patient Dashboard",
            "GET",
            "dashboard/patient",
            200
        )
        return success

    def test_doctor_dashboard(self):
        """Test doctor dashboard endpoint"""
        success, response = self.run_test(
            "Doctor Dashboard",
            "GET",
            "dashboard/doctor",
            200
        )
        return success

    def test_emergency_endpoint(self):
        """Test emergency endpoint"""
        success, response = self.run_test(
            "Emergency Alert",
            "POST",
            "emergency",
            200
        )
        return success

    def test_currency_endpoint(self):
        """Test currency endpoint"""
        success, response = self.run_test(
            "Currency Map",
            "GET",
            "currency",
            200
        )
        return success

    def test_admin_endpoints(self):
        """Test admin-specific endpoints"""
        if not hasattr(self, 'admin_user'):
            self.log_result("Admin Endpoints", False, "Admin user not available")
            return False
            
        # Test admin users list
        success1, response = self.run_test(
            "Admin - Users List",
            "GET",
            "admin/users",
            200
        )
        
        # Test admin users list with role filter
        success2, _ = self.run_test(
            "Admin - Users List (Patients Only)",
            "GET",
            "admin/users?role=patient",
            200
        )
        
        # Test admin complaints list
        success3, _ = self.run_test(
            "Admin - Complaints List",
            "GET",
            "complaints",
            200
        )
        
        return success1 and success2 and success3

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Therapy & Care API Testing...")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test basic endpoints
        self.test_captcha_endpoint()
        self.test_currency_endpoint()
        self.test_doctors_list_endpoint()
        self.test_doctors_filtering()
        
        # Test user registration
        self.test_patient_signup()
        self.test_doctor_signup()
        
        # Test patient authentication and patient-specific endpoints
        self.test_patient_signin_with_captcha()
        if hasattr(self, 'test_patient'):
            self.test_consultation_booking()
            self.test_patient_consultations()
            self.test_patient_dashboard()
            self.test_emergency_endpoint()
        
        # Test doctor authentication and doctor-specific endpoints
        self.test_doctor_signin_with_captcha()
        if hasattr(self, 'test_doctor'):
            self.test_doctor_consultations()
            self.test_doctor_dashboard()
        
        # Test admin authentication and admin-specific endpoints
        self.test_admin_signin()
        if hasattr(self, 'admin_user'):
            self.test_admin_endpoints()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        print(f"✅ Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print("\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   • {result['test']}: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test execution"""
    tester = TherapyCareAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta

class TravelSystemTester:
    def __init__(self, base_url="https://travel-agent-hub-8.preview.emergentagent.com"):
        self.base_url = base_url
        self.admin_token = None
        self.agent_token = None
        self.admin_user = None
        self.agent_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.customer_id = None
        self.booking_id = None
        self.commission_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@horntravel.com", "password": "admin123"}
        )
        if success:
            self.admin_token = response.get('token')
            self.admin_user = response.get('user')
            print(f"   Admin logged in: {self.admin_user.get('name', 'Unknown')}")
        return success

    def test_agent_login(self):
        """Test agent login"""
        success, response = self.run_test(
            "Agent Login",
            "POST",
            "auth/login",
            200,
            data={"email": "agent@horntravel.com", "password": "agent123"}
        )
        if success:
            self.agent_token = response.get('token')
            self.agent_user = response.get('user')
            print(f"   Agent logged in: {self.agent_user.get('name', 'Unknown')}")
        return success

    def test_invalid_login(self):
        """Test invalid login credentials"""
        success, _ = self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"email": "invalid@test.com", "password": "wrongpassword"}
        )
        return success

    def test_admin_dashboard_stats(self):
        """Test admin dashboard statistics"""
        success, response = self.run_test(
            "Admin Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token
        )
        if success:
            expected_keys = ['total_bookings', 'total_customers', 'total_agents', 'total_revenue', 'pending_commissions']
            for key in expected_keys:
                if key not in response:
                    print(f"   ⚠️  Missing key: {key}")
                    return False
        return success

    def test_agent_dashboard_stats(self):
        """Test agent dashboard statistics"""
        success, response = self.run_test(
            "Agent Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.agent_token
        )
        if success:
            expected_keys = ['total_bookings', 'total_revenue', 'total_commission', 'pending_commission']
            for key in expected_keys:
                if key not in response:
                    print(f"   ⚠️  Missing key: {key}")
                    return False
        return success

    def test_create_customer(self):
        """Test creating a new customer"""
        customer_data = {
            "name": "Test Customer",
            "email": "testcustomer@example.com",
            "phone": "+1234567890",
            "address": "123 Test Street, Test City",
            "passport_number": "T123456789",
            "nationality": "Australian",
            "notes": "Test customer for API testing"
        }
        
        success, response = self.run_test(
            "Create Customer",
            "POST",
            "customers",
            200,
            data=customer_data,
            token=self.admin_token
        )
        
        if success:
            self.customer_id = response.get('customer_id')
            print(f"   Created customer: {self.customer_id}")
        return success

    def test_get_customers(self):
        """Test getting customers list"""
        success, response = self.run_test(
            "Get Customers",
            "GET",
            "customers",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} customers")
        return success

    def test_get_agents(self):
        """Test getting agents list (admin only)"""
        success, response = self.run_test(
            "Get Agents (Admin)",
            "GET",
            "agents",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} agents")
        return success

    def test_agent_access_agents(self):
        """Test that agent can also view agents"""
        success, response = self.run_test(
            "Get Agents (Agent)",
            "GET",
            "agents",
            200,
            token=self.agent_token
        )
        return success

    def test_create_booking(self):
        """Test creating a booking"""
        if not self.customer_id:
            print("   ⚠️  No customer_id available, skipping booking creation")
            return False
            
        booking_data = {
            "customer_id": self.customer_id,
            "booking_type": "flight",
            "destination": "Sydney, Australia",
            "start_date": (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
            "end_date": (datetime.now() + timedelta(days=37)).strftime("%Y-%m-%d"),
            "travelers": 2,
            "total_amount": 2500.00,
            "commission_rate": 10.0,
            "notes": "Test flight booking for API testing"
        }
        
        success, response = self.run_test(
            "Create Booking",
            "POST",
            "bookings",
            200,
            data=booking_data,
            token=self.agent_token
        )
        
        if success:
            self.booking_id = response.get('booking_id')
            print(f"   Created booking: {self.booking_id}")
            print(f"   Email should be sent to customer and Horn Travel")
        return success

    def test_get_bookings(self):
        """Test getting bookings list"""
        success, response = self.run_test(
            "Get Bookings",
            "GET",
            "bookings",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} bookings")
        return success

    def test_get_commissions(self):
        """Test getting commissions list"""
        success, response = self.run_test(
            "Get Commissions",
            "GET",
            "commissions",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} commissions")
            if response:
                self.commission_id = response[0].get('commission_id')
        return success

    def test_pay_commission(self):
        """Test paying a commission (admin only)"""
        if not self.commission_id:
            print("   ⚠️  No commission_id available, skipping commission payment")
            return False
            
        success, response = self.run_test(
            "Pay Commission",
            "PUT",
            f"commissions/{self.commission_id}/pay",
            200,
            token=self.admin_token
        )
        return success

    def test_get_transactions(self):
        """Test getting transactions (admin only)"""
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} transactions")
        return success

    def test_create_expense_transaction(self):
        """Test creating an expense transaction (admin only)"""
        transaction_data = {
            "transaction_type": "expense",
            "category": "office_supplies",
            "amount": 150.00,
            "description": "Office supplies for the month"
        }
        
        success, response = self.run_test(
            "Create Expense Transaction",
            "POST",
            "transactions",
            200,
            data=transaction_data,
            token=self.admin_token
        )
        return success

    def test_agent_restricted_access(self):
        """Test that agent cannot access admin-only endpoints"""
        tests = [
            ("Agent Access Transactions", "GET", "transactions", 403),
            ("Agent Create Transaction", "POST", "transactions", 403),
        ]
        
        all_passed = True
        for test_name, method, endpoint, expected_status in tests:
            success, _ = self.run_test(
                test_name,
                method,
                endpoint,
                expected_status,
                data={"transaction_type": "expense", "category": "test", "amount": 100, "description": "test"} if method == "POST" else None,
                token=self.agent_token
            )
            if not success:
                all_passed = False
        
        return all_passed

    def test_monthly_reports(self):
        """Test monthly reports (admin only)"""
        success, response = self.run_test(
            "Monthly Reports",
            "GET",
            "reports/monthly",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} monthly reports")
        return success

    def test_activity_logs(self):
        """Test activity logs (admin only)"""
        success, response = self.run_test(
            "Activity Logs",
            "GET",
            "activity-logs",
            200,
            token=self.admin_token
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} activity logs")
        return success

def main():
    print("🚀 Starting Horn Travel Management System API Tests\n")
    print("=" * 60)
    
    tester = TravelSystemTester()
    
    # Authentication Tests
    print("\n📋 AUTHENTICATION TESTS")
    print("-" * 30)
    if not tester.test_admin_login():
        print("❌ Admin login failed - stopping tests")
        return 1
        
    if not tester.test_agent_login():
        print("❌ Agent login failed - stopping tests") 
        return 1
        
    tester.test_invalid_login()
    
    # Dashboard Tests
    print("\n📊 DASHBOARD TESTS")
    print("-" * 30)
    tester.test_admin_dashboard_stats()
    tester.test_agent_dashboard_stats()
    
    # Customer Management Tests
    print("\n👥 CUSTOMER MANAGEMENT TESTS")
    print("-" * 30)
    tester.test_create_customer()
    tester.test_get_customers()
    
    # Agent Management Tests
    print("\n🧑‍💼 AGENT MANAGEMENT TESTS")
    print("-" * 30)
    tester.test_get_agents()
    tester.test_agent_access_agents()
    
    # Booking Management Tests
    print("\n✈️ BOOKING MANAGEMENT TESTS")
    print("-" * 30)
    tester.test_create_booking()
    tester.test_get_bookings()
    
    # Commission Tests
    print("\n💰 COMMISSION TESTS")
    print("-" * 30)
    tester.test_get_commissions()
    tester.test_pay_commission()
    
    # Accounting Tests
    print("\n🧮 ACCOUNTING TESTS")
    print("-" * 30)
    tester.test_get_transactions()
    tester.test_create_expense_transaction()
    
    # Role-based Access Tests
    print("\n🔒 ROLE-BASED ACCESS TESTS")
    print("-" * 30)
    tester.test_agent_restricted_access()
    
    # Reports Tests
    print("\n📈 REPORTS TESTS")
    print("-" * 30)
    tester.test_monthly_reports()
    tester.test_activity_logs()
    
    # Print results
    print("\n" + "=" * 60)
    print(f"📊 FINAL RESULTS")
    print("-" * 30)
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"✅ Tests passed: {tester.tests_passed}/{tester.tests_run} ({success_rate:.1f}%)")
    
    if success_rate >= 80:
        print("🎉 Backend API tests passed successfully!")
        return 0
    else:
        print("⚠️ Some backend API tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
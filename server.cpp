#include "httplib.h"
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>
#include <map>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cctype>
#include <iomanip>
#include <algorithm>
using namespace std;

// ===================== DATA MODEL =====================
struct Profile {
    string id;
    string password;
    string lastName;
    string firstName;
    string middleName;
    int requiredUnits = 167;
};

struct GradeRecord {
    int year, semester;
    string code;
    double grade;
    int units;
};

struct RawItem {
    string label;     // e.g. "Quiz 1", "Activity 6"
    double score;     // -1 = not yet graded
    double maxScore;  // > 0
};

struct Component {
    string code;      // e.g. "COMPROG1"
    string name;      // e.g. "Quizzes"
    double weight;    // e.g. 20 (%)
    double score;     // -1 if using raw items or ungraded
    vector<RawItem> items;
};

struct StudentData {
    Profile profile;
    vector<GradeRecord> grades;
    vector<Component> parts;
};

struct Store {
    map<string, StudentData> students;
    string activeId;
    vector<string> badProfiles, badGrades, badParts;
};

const string PROFILE_FILE = "profile.txt";
const string GRADES_FILE  = "grades.txt";
const string PARTS_FILE   = "components.txt";

// ===================== HELPERS =====================
bool toNumber(const string &s, double &out) {
    istringstream in(s);
    char extra;
    return (in >> out) && !(in >> extra) && std::isfinite(out);
}
bool validGrade(double g) {
    return g == 0 || (g >= 1 && g <= 4 && g * 2 == floor(g * 2));
}
string trim(const string &s) {
    size_t a = s.find_first_not_of(" \t\r\n");
    if (a == string::npos) return "";
    size_t b = s.find_last_not_of(" \t\r\n");
    return s.substr(a, b - a + 1);
}
string toUpper(string s) {
    for (char &c : s) c = toupper((unsigned char)c);
    return s;
}
string fullNameOf(const Profile &p) {
    string out = p.lastName + ", " + p.firstName;
    if (!p.middleName.empty()) out += " " + p.middleName;
    return out;
}
string jsonEscape(const string &s) {
    string out;
    for (char c : s) {
        if (c == '"') out += "\\\"";
        else if (c == '\\') out += "\\\\";
        else if (c == '\n') out += "\\n";
        else if (c == '\r') out += "\\r";
        else out += c;
    }
    return out;
}
vector<string> split(const string &line) {
    vector<string> out;
    string item;
    istringstream in(line);
    while (getline(in, item, '|')) out.push_back(item);
    return out;
}

double totalWeightFor(const StudentData &d, const string &code, const string &excludeName = "") {
    double sum = 0;
    for (const auto &c : d.parts) {
        if (c.code == code && c.name != excludeName) sum += c.weight;
    }
    return sum;
}

int countComponentsFor(const StudentData &d, const string &code) {
    int cnt = 0;
    for (const auto &c : d.parts) if (c.code == code) cnt++;
    return cnt;
}

// ===================== FILE I/O =====================
bool safeWrite(const string &path, const vector<string> &lines) {
    string temp = path + ".tmp", backup = path + ".bak";
    ofstream out(temp.c_str());
    for (const string &l : lines) out << l << '\n';
    out.close();
    if (!out) return false;
    remove(backup.c_str());
    rename(path.c_str(), backup.c_str());
    if (rename(temp.c_str(), path.c_str()) != 0) {
        rename(backup.c_str(), path.c_str());
        return false;
    }
    return true;
}

void saveProfiles(const Store &st) {
    vector<string> lines = st.badProfiles;
    for (const auto &kv : st.students) {
        const Profile &p = kv.second.profile;
        lines.push_back(p.id + "|" + p.password + "|" + p.lastName + "|"
                        + p.firstName + "|" + p.middleName + "|" + to_string(p.requiredUnits));
    }
    safeWrite(PROFILE_FILE, lines);
}

void saveGrades(const Store &st) {
    vector<string> lines = st.badGrades;
    for (const auto &kv : st.students) {
        for (const GradeRecord &g : kv.second.grades) {
            ostringstream o;
            o << kv.first << '|' << g.year << '|' << g.semester << '|'
              << g.code << '|' << g.grade << '|' << g.units;
            lines.push_back(o.str());
        }
    }
    safeWrite(GRADES_FILE, lines);
}

void saveParts(const Store &st) {
    vector<string> lines = st.badParts;
    for (const auto &kv : st.students) {
        for (const Component &c : kv.second.parts) {
            if (c.items.empty()) {
                ostringstream o;
                o << setprecision(12) << kv.first << '|' << c.code << '|'
                  << c.name << '|' << c.weight << '|' << c.score;
                lines.push_back(o.str());
            } else {
                for (const RawItem &it : c.items) {
                    ostringstream o;
                    o << setprecision(12) << kv.first << '|' << c.code << '|'
                      << c.name << '|' << c.weight << '|' << it.label << '|'
                      << it.score << '|' << it.maxScore;
                    lines.push_back(o.str());
                }
            }
        }
    }
    safeWrite(PARTS_FILE, lines);
}

void loadAll(Store &st) {
    string line;

    // PROFILE_FILE: id|password|lastName|firstName|middleName|requiredUnits
    ifstream pf(PROFILE_FILE.c_str());
    while (getline(pf, line)) {
        if (line.empty() || line[0] == '#') continue;
        vector<string> f = split(line);
        double req;
        if (f.size() == 6 && !trim(f[0]).empty() && !trim(f[1]).empty()
            && !trim(f[2]).empty() && !trim(f[3]).empty()
            && toNumber(trim(f[5]), req) && req >= 1 && req <= 500) {
            StudentData sd;
            sd.profile = {trim(f[0]), trim(f[1]), trim(f[2]), trim(f[3]), trim(f[4]), (int)req};
            st.students[sd.profile.id] = sd;
        } else {
            st.badProfiles.push_back(line);
        }
    }

    // GRADES_FILE: id|year|semester|code|grade|units
    ifstream gf(GRADES_FILE.c_str());
    while (getline(gf, line)) {
        if (line.empty() || line[0] == '#') continue;
        vector<string> f = split(line);
        double y, s, gr, u;
        if (f.size() == 6 && st.students.count(trim(f[0]))
            && toNumber(f[1], y) && toNumber(f[2], s) && !trim(f[3]).empty()
            && toNumber(f[4], gr) && toNumber(f[5], u)
            && y >= 1 && y <= 6 && s >= 1 && s <= 3 && validGrade(gr) && u >= 1 && u <= 12) {
            st.students[trim(f[0])].grades.push_back({(int)y, (int)s, trim(f[3]), gr, (int)u});
        } else {
            st.badGrades.push_back(line);
        }
    }

    // PARTS_FILE supports:
    //   5 fields (legacy): id|code|name|weight|score
    //   7 fields (raw):    id|code|name|weight|itemLabel|rawScore|maxScore
    ifstream cf(PARTS_FILE.c_str());
    while (getline(cf, line)) {
        if (line.empty() || line[0] == '#') continue;
        vector<string> f = split(line);
        if (f.size() == 5) {
            double w, sc;
            string id = trim(f[0]), code = trim(f[1]), name = trim(f[2]);
            if (st.students.count(id) && !code.empty() && !name.empty()
                && toNumber(f[3], w) && toNumber(f[4], sc)
                && w > 0 && w <= 100 && (sc == -1 || (sc >= 0 && sc <= 100))) {
                st.students[id].parts.push_back({code, name, w, sc, {}});
            } else {
                st.badParts.push_back(line);
            }
        } else if (f.size() == 7) {
            double w, sc, mx;
            string id = trim(f[0]), code = trim(f[1]), name = trim(f[2]), label = trim(f[4]);
            if (st.students.count(id) && !code.empty() && !name.empty() && !label.empty()
                && toNumber(f[3], w) && toNumber(f[5], sc) && toNumber(f[6], mx)
                && w > 0 && w <= 100 && mx > 0 && (sc == -1 || (sc >= 0 && sc <= mx))) {
                auto &parts = st.students[id].parts;
                Component *found = nullptr;
                for (auto &c : parts) {
                    if (c.code == code && c.name == name) { found = &c; break; }
                }
                if (!found) {
                    parts.push_back({code, name, w, -1, {}});
                    found = &parts.back();
                }
                found->weight = w;
                found->items.push_back({label, sc, mx});
            } else {
                st.badParts.push_back(line);
            }
        } else {
            st.badParts.push_back(line);
        }
    }

    size_t bad = st.badProfiles.size() + st.badGrades.size() + st.badParts.size();
    if (bad) cout << "Warning: skipped " << bad << " unreadable line(s) in data files." << endl;
}

// ===================== CALCULATIONS =====================
struct Totals { double units = 0, points = 0, earned = 0, lowest = 4; };

Totals getTotals(const StudentData &d, int year = 0, int sem = 0) {
    Totals t;
    for (const GradeRecord &g : d.grades) {
        if ((year && g.year != year) || (sem && g.semester != sem)) continue;
        t.units += g.units;
        t.points += g.grade * g.units;
        if (g.grade >= 1) t.earned += g.units;
        if (g.grade < t.lowest) t.lowest = g.grade;
    }
    return t;
}
double gpaOf(const Totals &t) {
    return t.units > 0 ? round(t.points / t.units * 100 + 1e-7) / 100 : 0;
}
int findRecord(const StudentData &d, int year, int sem, const string &code) {
    for (size_t i = 0; i < d.grades.size(); i++)
        if (d.grades[i].year == year && d.grades[i].semester == sem && d.grades[i].code == code)
            return (int)i;
    return -1;
}

string buildStudentsListJson(const Store &st) {
    ostringstream o;
    o << "[";
    bool first = true;
    for (const auto &kv : st.students) {
        if (!first) o << ",";
        first = false;
        const Profile &p = kv.second.profile;
        o << "{\"id\":\"" << jsonEscape(p.id)
          << "\",\"fullName\":\"" << jsonEscape(fullNameOf(p)) << "\"}";
    }
    o << "]";
    return o.str();
}

string buildStateJson(const Store &st) {
    if (st.activeId.empty() || !st.students.count(st.activeId)) {
        return "{\"loggedIn\":false,\"students\":" + buildStudentsListJson(st) + "}";
    }
    const StudentData &d = st.students.at(st.activeId);
    Totals all = getTotals(d);
    ostringstream o;
    o << fixed << setprecision(2);
    o << "{\"loggedIn\":true,";
    o << "\"students\":" << buildStudentsListJson(st) << ",";
    o << "\"activeId\":\"" << jsonEscape(st.activeId) << "\",";
    o << "\"profile\":{"
      << "\"id\":\"" << jsonEscape(d.profile.id) << "\","
      << "\"lastName\":\"" << jsonEscape(d.profile.lastName) << "\","
      << "\"firstName\":\"" << jsonEscape(d.profile.firstName) << "\","
      << "\"middleName\":\"" << jsonEscape(d.profile.middleName) << "\","
      << "\"fullName\":\"" << jsonEscape(fullNameOf(d.profile)) << "\","
      << "\"requiredUnits\":" << d.profile.requiredUnits << "},";
    o << "\"overallGpa\":" << gpaOf(all)
      << ",\"earnedUnits\":" << all.earned
      << ",\"totalUnits\":" << all.units
      << ",\"lowestGrade\":" << (all.units > 0 ? all.lowest : 0) << ",";

    o << "\"grades\":[";
    for (size_t i = 0; i < d.grades.size(); i++) {
        const auto &g = d.grades[i];
        if (i) o << ",";
        o << "{\"year\":" << g.year << ",\"semester\":" << g.semester
          << ",\"code\":\"" << jsonEscape(g.code) << "\",\"grade\":" << g.grade
          << ",\"units\":" << g.units << "}";
    }
    o << "],";

    o << "\"terms\":[";
    bool firstTerm = true;
    for (int y = 6; y >= 1; y--) {
        for (int s = 3; s >= 1; s--) {
            Totals t = getTotals(d, y, s);
            if (t.units == 0) continue;
            if (!firstTerm) o << ",";
            firstTerm = false;
            double gpa = gpaOf(t);
            string dl = "Not eligible";
            if (t.lowest >= 2.0 && gpa >= 3.30) {
                dl = (gpa >= 3.60 ? "First Honors" : "Second Honors");
                if (t.units < 18) dl += " (if full load)";
            }
            o << "{\"year\":" << y << ",\"semester\":" << s
              << ",\"units\":" << t.units << ",\"gpa\":" << gpa
              << ",\"deansList\":\"" << dl << "\"}";
        }
    }
    o << "],";

    o << "\"honors\":[";
    const char *names[] = {"Summa Cum Laude", "Magna Cum Laude", "Cum Laude", "Honorable Mention"};
    const double cut[]  = {3.80, 3.60, 3.40, 3.30};
    double remaining = d.profile.requiredUnits - all.earned;
    for (int i = 0; i < 4; i++) {
        if (i) o << ",";
        string status;
        double avgNeeded = -1;
        if (d.profile.requiredUnits == 0) status = "Set profile first";
        else if (all.units > 0 && all.lowest < 2.0) status = "Disqualified (grade < 2.00)";
        else if (remaining <= 0) status = (gpaOf(all) >= cut[i] ? "GPA qualifies" : "Not reached");
        else {
            double needed = cut[i] * (all.units + remaining) - all.points;
            if (needed > 4.0 * remaining + 1e-7) status = "No longer achievable";
            else if (needed <= 2.0 * remaining) status = "Keep grades >= 2.00";
            else { avgNeeded = needed / remaining; status = "Achievable"; }
        }
        o << "{\"name\":\"" << names[i] << "\",\"cutoff\":" << cut[i]
          << ",\"status\":\"" << status << "\",\"avgNeeded\":" << avgNeeded << "}";
    }
    o << "],";

    o << "\"components\":[";
    for (size_t i = 0; i < d.parts.size(); i++) {
        const auto &c = d.parts[i];
        if (i) o << ",";
        double pct = -1;
        if (!c.items.empty()) {
            double got = 0, mx = 0;
            for (const RawItem &it : c.items) {
                if (it.score >= 0) { got += it.score; mx += it.maxScore; }
            }
            if (mx > 0) pct = (got / mx) * 100.0;
        } else if (c.score >= 0) {
            pct = c.score;
        }
        o << "{\"code\":\"" << jsonEscape(c.code)
          << "\",\"name\":\"" << jsonEscape(c.name)
          << "\",\"weight\":" << c.weight
          << ",\"score\":" << c.score
          << ",\"pct\":" << pct
          << ",\"items\":[";
        for (size_t j = 0; j < c.items.size(); j++) {
            const auto &it = c.items[j];
            if (j) o << ",";
            o << "{\"label\":\"" << jsonEscape(it.label)
              << "\",\"score\":" << it.score
              << ",\"maxScore\":" << it.maxScore << "}";
        }
        o << "]}";
    }
    o << "]}";
    return o.str();
}

// ===================== SERVER =====================
int main() {
    Store st;
    loadAll(st);

    httplib::Server svr;
    svr.set_mount_point("/", "./public");

    svr.Get("/api/state", [&](const httplib::Request &, httplib::Response &res) {
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/login", [&](const httplib::Request &req, httplib::Response &res) {
        string id = trim(req.get_param_value("id"));
        string pw = req.get_param_value("password");
        if (!st.students.count(id)) {
            res.status = 404;
            res.set_content("{\"error\":\"Student ID not found.\"}", "application/json");
            return;
        }
        if (st.students[id].profile.password != pw) {
            res.status = 401;
            res.set_content("{\"error\":\"Incorrect password.\"}", "application/json");
            return;
        }
        st.activeId = id;
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/logout", [&](const httplib::Request &, httplib::Response &res) {
        st.activeId.clear();
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/register", [&](const httplib::Request &req, httplib::Response &res) {
        string id = trim(req.get_param_value("id"));
        string pw = req.get_param_value("password");
        string ln = toUpper(trim(req.get_param_value("lastName")));
        string fn = toUpper(trim(req.get_param_value("firstName")));
        string mn = toUpper(trim(req.get_param_value("middleName")));
        double reqUnits = 167;
        if (id.empty() || pw.empty() || ln.empty() || fn.empty()
            || !toNumber(req.get_param_value("requiredUnits"), reqUnits)
            || reqUnits < 1 || reqUnits > 500) {
            res.status = 400;
            res.set_content("{\"error\":\"Fill in ID, password, Last Name, First Name, and Required Units.\"}", "application/json");
            return;
        }
        if (st.students.count(id)) {
            res.status = 409;
            res.set_content("{\"error\":\"That Student ID is already registered.\"}", "application/json");
            return;
        }
        StudentData sd;
        sd.profile = {id, pw, ln, fn, mn, (int)reqUnits};
        st.students[id] = sd;
        st.activeId = id;
        saveProfiles(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/profile", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        string id = trim(req.get_param_value("id"));
        string ln = toUpper(trim(req.get_param_value("lastName")));
        string fn = toUpper(trim(req.get_param_value("firstName")));
        string mn = toUpper(trim(req.get_param_value("middleName")));
        double reqUnits = 0;
        if (id.empty() || ln.empty() || fn.empty()
            || !toNumber(req.get_param_value("requiredUnits"), reqUnits)
            || reqUnits < 1 || reqUnits > 500) {
            res.status = 400;
            res.set_content("{\"error\":\"Invalid profile fields.\"}", "application/json");
            return;
        }
        string existingPw = st.students[st.activeId].profile.password;
        if (id != st.activeId) {
            if (st.students.count(id)) {
                res.status = 409;
                res.set_content("{\"error\":\"Another student already uses that ID.\"}", "application/json");
                return;
            }
            StudentData moved = st.students[st.activeId];
            st.students.erase(st.activeId);
            moved.profile = {id, existingPw, ln, fn, mn, (int)reqUnits};
            st.students[id] = moved;
            st.activeId = id;
            saveGrades(st);
            saveParts(st);
        } else {
            st.students[st.activeId].profile = {id, existingPw, ln, fn, mn, (int)reqUnits};
        }
        saveProfiles(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/grades/add", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        double y, s, gr, u;
        string code = toUpper(trim(req.get_param_value("code")));
        if (!toNumber(req.get_param_value("year"), y) || !toNumber(req.get_param_value("semester"), s)
            || !toNumber(req.get_param_value("grade"), gr) || !toNumber(req.get_param_value("units"), u)
            || code.empty() || y < 1 || y > 6 || s < 1 || s > 3 || !validGrade(gr) || u < 1 || u > 12) {
            res.status = 400;
            res.set_content("{\"error\":\"Invalid grade data.\"}", "application/json");
            return;
        }
        if (findRecord(d, (int)y, (int)s, code) >= 0) {
            res.status = 409;
            res.set_content("{\"error\":\"Subject already exists in this term.\"}", "application/json");
            return;
        }
        d.grades.push_back({(int)y, (int)s, code, gr, (int)u});
        saveGrades(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/grades/update", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        double y, s, gr, u;
        string code = toUpper(trim(req.get_param_value("code")));
        if (!toNumber(req.get_param_value("year"), y) || !toNumber(req.get_param_value("semester"), s)
            || !toNumber(req.get_param_value("grade"), gr) || !toNumber(req.get_param_value("units"), u)
            || !validGrade(gr) || u < 1 || u > 12) {
            res.status = 400;
            res.set_content("{\"error\":\"Invalid update data.\"}", "application/json");
            return;
        }
        int idx = findRecord(d, (int)y, (int)s, code);
        if (idx < 0) {
            res.status = 404;
            res.set_content("{\"error\":\"Record not found.\"}", "application/json");
            return;
        }
        d.grades[idx].grade = gr;
        d.grades[idx].units = (int)u;
        saveGrades(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/grades/delete", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        double y, s;
        string code = toUpper(trim(req.get_param_value("code")));
        if (!toNumber(req.get_param_value("year"), y) || !toNumber(req.get_param_value("semester"), s)) {
            res.status = 400;
            return;
        }
        int idx = findRecord(d, (int)y, (int)s, code);
        if (idx >= 0) {
            d.grades.erase(d.grades.begin() + idx);
            saveGrades(st);
        }
        res.set_content(buildStateJson(st), "application/json");
    });

    svr.Post("/api/components/delete", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        string code = toUpper(trim(req.get_param_value("code")));
        string name = trim(req.get_param_value("name"));
        for (int i = (int)d.parts.size() - 1; i >= 0; i--) {
            if (d.parts[i].code == code && d.parts[i].name == name)
                d.parts.erase(d.parts.begin() + i);
        }
        saveParts(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    // POST add/update a raw item score inside a component (enforces max 6 breakdowns & <= 100%)
    svr.Post("/api/components/item/save", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        string code  = toUpper(trim(req.get_param_value("code")));
        string name  = trim(req.get_param_value("name"));
        string label = trim(req.get_param_value("label"));
        double weight = 0, score = -1, maxScore = 0;

        if (code.empty() || name.empty() || label.empty()
            || !toNumber(req.get_param_value("weight"), weight) || weight <= 0 || weight > 100
            || !toNumber(req.get_param_value("maxScore"), maxScore) || maxScore <= 0) {
            res.status = 400;
            res.set_content("{\"error\":\"Enter valid course, component, weight (1–100), item name, and max score.\"}", "application/json");
            return;
        }
        string scStr = trim(req.get_param_value("score"));
        if (!scStr.empty()) {
            if (!toNumber(scStr, score) || score < 0 || score > maxScore) {
                res.status = 400;
                res.set_content("{\"error\":\"Raw score must be between 0 and max score.\"}", "application/json");
                return;
            }
        }

        Component *found = nullptr;
        for (auto &c : d.parts) {
            if (c.code == code && c.name == name) { found = &c; break; }
        }

        if (!found && countComponentsFor(d, code) >= 6) {
            res.status = 400;
            res.set_content("{\"error\":\"Maximum of 6 breakdowns reached for this subject.\"}", "application/json");
            return;
        }

        double otherWeight = totalWeightFor(d, code, name);
        if (otherWeight + weight > 100.0 + 1e-6) {
            double left = max(0.0, 100.0 - otherWeight);
            ostringstream err;
            err << fixed << setprecision(1)
                << "{\"error\":\"Total weight cannot exceed 100%. Only " << left << "% remaining.\"}";
            res.status = 400;
            res.set_content(err.str(), "application/json");
            return;
        }

        if (!found) {
            d.parts.push_back({code, name, weight, -1, {}});
            found = &d.parts.back();
        }
        found->weight = weight;
        bool updated = false;
        for (auto &it : found->items) {
            if (it.label == label) {
                it.score = score;
                it.maxScore = maxScore;
                updated = true;
                break;
            }
        }
        if (!updated) found->items.push_back({label, score, maxScore});
        saveParts(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    // POST rename a component and/or update its percentage weight (enforces <= 100%)
    svr.Post("/api/components/update", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        string code    = toUpper(trim(req.get_param_value("code")));
        string oldName = trim(req.get_param_value("oldName"));
        string newName = trim(req.get_param_value("newName"));
        double weight  = 0;

        if (code.empty() || oldName.empty() || newName.empty()
            || !toNumber(req.get_param_value("weight"), weight) || weight <= 0 || weight > 100) {
            res.status = 400;
            res.set_content("{\"error\":\"Enter a valid name and weight (1–100%).\"}", "application/json");
            return;
        }

        Component *src = nullptr;
        Component *dst = nullptr;
        for (auto &c : d.parts) {
            if (c.code == code && c.name == oldName) src = &c;
            if (c.code == code && c.name == newName) dst = &c;
        }
        if (!src) {
            res.status = 404;
            res.set_content("{\"error\":\"Component not found.\"}", "application/json");
            return;
        }

        double otherWeight = 0;
        for (const auto &c : d.parts) {
            if (c.code == code && c.name != oldName && c.name != newName) {
                otherWeight += c.weight;
            }
        }
        if (otherWeight + weight > 100.0 + 1e-6) {
            double left = max(0.0, 100.0 - otherWeight);
            ostringstream err;
            err << fixed << setprecision(1)
                << "{\"error\":\"Total weight cannot exceed 100%. Only " << left << "% remaining.\"}";
            res.status = 400;
            res.set_content(err.str(), "application/json");
            return;
        }

        if (dst && dst != src) {
            for (const auto &it : src->items) dst->items.push_back(it);
            dst->weight = weight;
            for (int i = (int)d.parts.size() - 1; i >= 0; i--) {
                if (d.parts[i].code == code && d.parts[i].name == oldName) {
                    d.parts.erase(d.parts.begin() + i);
                    break;
                }
            }
        } else {
            src->name = newName;
            src->weight = weight;
        }
        saveParts(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    // POST delete a raw item inside a component
    svr.Post("/api/components/item/delete", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        string code  = toUpper(trim(req.get_param_value("code")));
        string name  = trim(req.get_param_value("name"));
        string label = trim(req.get_param_value("label"));
        for (auto &c : d.parts) {
            if (c.code == code && c.name == name) {
                for (int i = (int)c.items.size() - 1; i >= 0; i--) {
                    if (c.items[i].label == label) c.items.erase(c.items.begin() + i);
                }
                break;
            }
        }
        saveParts(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    // POST edit a raw item (score, maxScore, label) OR move it to another component
    svr.Post("/api/components/item/move", [&](const httplib::Request &req, httplib::Response &res) {
        if (st.activeId.empty()) { res.status = 401; return; }
        StudentData &d = st.students[st.activeId];
        string code     = toUpper(trim(req.get_param_value("code")));
        string oldComp  = trim(req.get_param_value("oldComp"));
        string oldLabel = trim(req.get_param_value("oldLabel"));
        string newComp  = trim(req.get_param_value("newComp"));
        string newLabel = trim(req.get_param_value("newLabel"));
        double score = -1, maxScore = 0;

        if (code.empty() || oldComp.empty() || oldLabel.empty() || newComp.empty() || newLabel.empty()
            || !toNumber(req.get_param_value("maxScore"), maxScore) || maxScore <= 0) {
            res.status = 400;
            res.set_content("{\"error\":\"Invalid item fields.\"}", "application/json");
            return;
        }
        string scStr = trim(req.get_param_value("score"));
        if (!scStr.empty()) {
            if (!toNumber(scStr, score) || score < 0 || score > maxScore) {
                res.status = 400;
                res.set_content("{\"error\":\"Score must be between 0 and max score.\"}", "application/json");
                return;
            }
        }

        bool found = false;
        for (auto &c : d.parts) {
            if (c.code == code && c.name == oldComp) {
                for (int i = (int)c.items.size() - 1; i >= 0; i--) {
                    if (c.items[i].label == oldLabel) {
                        c.items.erase(c.items.begin() + i);
                        found = true;
                        break;
                    }
                }
                break;
            }
        }
        if (!found) {
            res.status = 404;
            res.set_content("{\"error\":\"Item not found.\"}", "application/json");
            return;
        }

        Component *dst = nullptr;
        for (auto &c : d.parts) {
            if (c.code == code && c.name == newComp) { dst = &c; break; }
        }
        if (!dst) {
            if (countComponentsFor(d, code) >= 6) {
                res.status = 400;
                res.set_content("{\"error\":\"Maximum of 6 breakdowns reached for this subject.\"}", "application/json");
                return;
            }
            double rem = max(0.0, 100.0 - totalWeightFor(d, code));
            if (rem <= 0.0) {
                res.status = 400;
                res.set_content("{\"error\":\"No remaining % weight to create a new breakdown.\"}", "application/json");
                return;
            }
            d.parts.push_back({code, newComp, min(10.0, rem), -1, {}});
            dst = &d.parts.back();
        }
        dst->items.push_back({newLabel, score, maxScore});
        saveParts(st);
        res.set_content(buildStateJson(st), "application/json");
    });

    cout << "GPA Portal running at http://localhost:8080" << endl;
    svr.listen("0.0.0.0", 8080);
    return 0;
}
// packages/validation/src/workflow.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ReportStatus as S, Role as R, WorkflowAction as A } from "@repo/contracts";
import { availableActions, canDo, canEditReport, EDITABLE_STATUSES, eventOf, nextStatus, noteRequired } from "./workflow";

describe("অবস্থা-যন্ত্র", () => {
  it("জমা: খসড়া, সংশোধন-চাওয়া ও বাতিল থেকে জমা হয়", () => {
    for (const from of [S.DRAFT, S.REVISION_REQUESTED, S.REJECTED]) {
      assert.equal(nextStatus(from, A.SUBMIT), S.SUBMITTED);
    }
    assert.equal(nextStatus(S.SUBMITTED, A.SUBMIT), null);
    assert.equal(nextStatus(S.APPROVED, A.SUBMIT), null);
  });
  it("পর্যালোচনা শুধু জমা-হওয়া রিপোর্টে", () => {
    assert.equal(nextStatus(S.SUBMITTED, A.APPROVE), S.APPROVED);
    assert.equal(nextStatus(S.SUBMITTED, A.REJECT), S.REJECTED);
    assert.equal(nextStatus(S.SUBMITTED, A.REQUEST_REVISION), S.REVISION_REQUESTED);
    for (const from of [S.DRAFT, S.APPROVED, S.REJECTED, S.REVISION_REQUESTED]) {
      assert.equal(nextStatus(from, A.APPROVE), null);
      assert.equal(nextStatus(from, A.REJECT), null);
      assert.equal(nextStatus(from, A.REQUEST_REVISION), null);
    }
  });
  it("পুনরায় খোলা: অনুমোদিত বা বাতিল থেকে সংশোধনে", () => {
    assert.equal(nextStatus(S.APPROVED, A.REOPEN), S.REVISION_REQUESTED);
    assert.equal(nextStatus(S.REJECTED, A.REOPEN), S.REVISION_REQUESTED);
    assert.equal(nextStatus(S.DRAFT, A.REOPEN), null);
    assert.equal(nextStatus(S.SUBMITTED, A.REOPEN), null);
  });
  it("সম্পাদনাযোগ্য অবস্থা", () => {
    assert.deepEqual([...EDITABLE_STATUSES].sort(), [S.DRAFT, S.REJECTED, S.REVISION_REQUESTED].sort());
  });
  it("মন্তব্য বাধ্যতামূলক: বাতিল, সংশোধন-অনুরোধ, পুনরায় খোলা", () => {
    assert.ok(noteRequired(A.REJECT) && noteRequired(A.REQUEST_REVISION) && noteRequired(A.REOPEN));
    assert.ok(!noteRequired(A.APPROVE) && !noteRequired(A.SUBMIT));
  });
  it("প্রতিটি কাজের একটি ঘটনা আছে", () => {
    for (const a of Object.values(A)) assert.ok(eventOf(a));
  });
});

describe("ভূমিকা-অনুমতি", () => {
  it("থানা অ্যাডমিন জমা দিতে পারে, অনুমোদন পারে না", () => {
    assert.ok(canDo(R.THANA_ADMIN, A.SUBMIT, S.DRAFT));
    assert.ok(!canDo(R.THANA_ADMIN, A.APPROVE, S.SUBMITTED));
    assert.deepEqual(availableActions(R.THANA_ADMIN, S.SUBMITTED), []);
  });
  it("ভিউয়ার কিছুই করতে পারে না", () => {
    for (const s of Object.values(S)) assert.deepEqual(availableActions(R.VIEWER, s), []);
  });
  it("শাখা অ্যাডমিন পর্যালোচনা করে; অনুমোদিত রিপোর্ট খুলতে পারে না", () => {
    assert.deepEqual(
      availableActions(R.BRANCH_ADMIN, S.SUBMITTED).sort(),
      [A.APPROVE, A.REJECT, A.REQUEST_REVISION].sort(),
    );
    assert.ok(!canDo(R.BRANCH_ADMIN, A.REOPEN, S.APPROVED));
    assert.ok(canDo(R.BRANCH_ADMIN, A.REOPEN, S.REJECTED));
  });
  it("শাখা ও সুপার অ্যাডমিন থানার রিপোর্ট জমা দিতে পারে না", () => {
    for (const role of [R.SUPER_ADMIN, R.BRANCH_ADMIN, R.VIEWER]) {
      for (const s of [S.DRAFT, S.REVISION_REQUESTED, S.REJECTED]) {
        assert.ok(!canDo(role, A.SUBMIT, s), `${role} ${s}`);
        assert.ok(!availableActions(role, s).includes(A.SUBMIT));
      }
    }
  });
  it("সম্পাদনা: শুধু থানা অ্যাডমিন, শুধু খসড়া/সংশোধন/বাতিল অবস্থায়", () => {
    for (const s of Object.values(S)) {
      assert.equal(canEditReport(R.THANA_ADMIN, s), EDITABLE_STATUSES.includes(s), s);
      assert.ok(!canEditReport(R.SUPER_ADMIN, s));
      assert.ok(!canEditReport(R.BRANCH_ADMIN, s));
      assert.ok(!canEditReport(R.VIEWER, s));
    }
    // জমা ও অনুমোদনের পর থানাও লিখতে পারে না
    assert.ok(!canEditReport(R.THANA_ADMIN, S.SUBMITTED));
    assert.ok(!canEditReport(R.THANA_ADMIN, S.APPROVED));
  });
  it("সুপার অ্যাডমিন অনুমোদিত রিপোর্ট আবার খুলতে পারে", () => {
    assert.deepEqual(availableActions(R.SUPER_ADMIN, S.APPROVED), [A.REOPEN]);
  });
  it("থানা অ্যাডমিন সংশোধনের অনুরোধ পাওয়া রিপোর্ট আবার জমা দিতে পারে", () => {
    assert.deepEqual(availableActions(R.THANA_ADMIN, S.REVISION_REQUESTED), [A.SUBMIT]);
    assert.deepEqual(availableActions(R.THANA_ADMIN, S.REJECTED), [A.SUBMIT]);
    assert.deepEqual(availableActions(R.THANA_ADMIN, S.APPROVED), []);
  });
});
